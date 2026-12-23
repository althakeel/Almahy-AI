import { createSign } from 'node:crypto';
import type { ServerConfig } from './config';

/**
 * Google Calendar through a service account (no extra libraries).
 * Share each lawyer's calendar with the service account email ("Make changes to events").
 */

let cached: { token: string; exp: number; email: string } | null = null;

const b64url = (s: string | Buffer) =>
  Buffer.from(s).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

export async function accessToken(cfg: ServerConfig): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.email === cfg.google.clientEmail && cached.exp - 60 > now) return cached.token;

  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(
    JSON.stringify({
      iss: cfg.google.clientEmail,
      scope: 'https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/spreadsheets',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claims}`);
  const signature = b64url(signer.sign(cfg.google.privateKey));

  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claims}.${signature}`,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const j = (await r.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
  };
  if (!r.ok || !j.access_token) {
    throw new Error(
      `Google sign-in failed: ${j.error_description || r.status}. Paste the full JSON key file of the service account again.`
    );
  }
  cached = { token: j.access_token, exp: now + (j.expires_in ?? 3600), email: cfg.google.clientEmail };
  return j.access_token;
}

export interface BusyRange {
  start: number;
  end: number;
}

export async function busyTimes(
  cfg: ServerConfig,
  calendarId: string,
  from: Date,
  to: Date
): Promise<BusyRange[]> {
  const token = await accessToken(cfg);
  const r = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      timeMin: from.toISOString(),
      timeMax: to.toISOString(),
      timeZone: 'Asia/Dubai',
      items: [{ id: calendarId }],
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const j = (await r.json().catch(() => ({}))) as {
    calendars?: Record<string, { busy?: { start: string; end: string }[]; errors?: { reason?: string }[] }>;
    error?: { message?: string };
  };
  if (!r.ok) throw new Error(`Google Calendar: ${j.error?.message || r.status}`);
  const cal = j.calendars?.[calendarId];
  if (cal?.errors?.length) {
    throw new Error(
      `Google Calendar cannot read "${calendarId}" (${cal.errors[0].reason}). Share it with ${cfg.google.clientEmail}.`
    );
  }
  return (cal?.busy ?? []).map((b) => ({ start: Date.parse(b.start), end: Date.parse(b.end) }));
}

export async function createEvent(
  cfg: ServerConfig,
  calendarId: string,
  ev: { summary: string; description: string; start: string; end: string; location?: string }
): Promise<string> {
  const token = await accessToken(cfg);
  const r = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        summary: ev.summary,
        description: ev.description,
        location: ev.location,
        start: { dateTime: ev.start, timeZone: 'Asia/Dubai' },
        end: { dateTime: ev.end, timeZone: 'Asia/Dubai' },
        reminders: { useDefault: true },
      }),
      signal: AbortSignal.timeout(15_000),
    }
  );
  const j = (await r.json().catch(() => ({}))) as { htmlLink?: string; error?: { message?: string } };
  if (!r.ok) throw new Error(`Google Calendar: ${j.error?.message || r.status}`);
  return j.htmlLink ?? '';
}
