import type { ServerConfig } from './config';

/** Zoom "Server-to-Server OAuth" app: creates meetings without anyone signing in. */

let cached: { token: string; exp: number; who: string } | null = null;

async function accessToken(cfg: ServerConfig): Promise<string> {
  const now = Date.now();
  const who = `${cfg.zoom.accountId}:${cfg.zoom.clientId}:${cfg.zoom.clientSecret.slice(-6)}`;
  if (cached && cached.who === who && cached.exp - 60_000 > now) return cached.token;
  const basic = Buffer.from(`${cfg.zoom.clientId}:${cfg.zoom.clientSecret}`).toString('base64');
  const r = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(
      cfg.zoom.accountId
    )}`,
    { method: 'POST', headers: { Authorization: `Basic ${basic}` }, signal: AbortSignal.timeout(15_000) }
  );
  const j = (await r.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    reason?: string;
    error?: string;
  };
  if (!r.ok || !j.access_token) {
    const reason = j.reason || j.error || String(r.status);
    const hint = /client/i.test(reason)
      ? ' Check the Client ID and Client Secret.'
      : /account/i.test(reason)
      ? ' Check the Account ID.'
      : /activ/i.test(reason)
      ? ' Activate the app in the Zoom App Marketplace.'
      : '';
    throw new Error(`Zoom sign-in failed: ${reason}.${hint}`);
  }
  cached = { token: j.access_token, exp: now + (j.expires_in ?? 3600) * 1000, who };
  return j.access_token;
}

async function zoomFetch(cfg: ServerConfig, path: string, init: RequestInit = {}) {
  const token = await accessToken(cfg);
  const r = await fetch(`https://api.zoom.us/v2${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(15_000),
  });
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown> & { code?: number; message?: string };
  if (!r.ok) {
    const hint =
      j.code === 4711 || j.code === 4700
        ? ' The Zoom app is missing a scope: add it under Scopes, then click Activate again.'
        : j.code === 1001
        ? ' Set the host to the email of a licensed user in your Zoom account.'
        : '';
    throw Object.assign(new Error(`Zoom: ${String(j.message || r.status).replace(/\.$/, '')}.${hint}`), { code: j.code, status: r.status });
  }
  return j;
}

/** Signs in and, if the app may read users, confirms the meeting host exists. */
export async function checkZoom(cfg: ServerConfig): Promise<string> {
  await accessToken(cfg);
  return `${await checkHost(cfg)} ${await checkSummaries(cfg)}`;
}

/** Asks for the summary of a meeting that does not exist: "not found" proves the permission is there. */
async function checkSummaries(cfg: ServerConfig): Promise<string> {
  try {
    await zoomFetch(cfg, `/meetings/${encodeURIComponent('AAAAAAAAAAAAAAAAAAAAAA==')}/meeting_summary`);
    return 'AI meeting summaries: ready.';
  } catch (e) {
    const { code, status } = e as { code?: number; status?: number };
    if (code === 4711) return 'AI meeting summaries: add the scope meeting:read:summary:admin to the Zoom app, then Activate.';
    if (code === 200) return 'AI meeting summaries: need a paid Zoom plan (Pro or higher).';
    if (status === 404 || status === 400) return 'AI meeting summaries: ready.';
    return `AI meeting summaries: ${(e as Error).message}`;
  }
}

async function checkHost(cfg: ServerConfig): Promise<string> {
  try {
    const u = (await zoomFetch(cfg, `/users/${encodeURIComponent(cfg.zoom.userId)}`)) as {
      email?: string;
      first_name?: string;
      last_name?: string;
      type?: number;
    };
    const name = [u.first_name, u.last_name].filter(Boolean).join(' ');
    const plan = u.type === 1 ? ' (Basic plan: meetings are limited to 40 minutes)' : '';
    return `Signed in. Meetings will be hosted by ${name ? `${name} <${u.email}>` : u.email}${plan}.`;
  } catch (e) {
    if ((e as { code?: number }).code === 4711) {
      return 'Signed in. (Add the scope user:read:user:admin if you also want the host checked here.)';
    }
    throw e;
  }
}

/** Lets people into a meeting without the host: no waiting room, join any time before the host. */
export async function openMeetingRoom(cfg: ServerConfig, meetingId: string): Promise<void> {
  await zoomFetch(cfg, `/meetings/${encodeURIComponent(meetingId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ settings: { waiting_room: false, join_before_host: true, jbh_time: 0 } }),
  });
}

/**
 * A fresh host link for a meeting. It carries a short-lived host key (about 2 hours), so the AI receptionist can
 * start the meeting itself instead of waiting for the host. Needs the scope meeting:read:meeting:admin.
 */
export async function hostStartUrl(cfg: ServerConfig, meetingId: string): Promise<string> {
  const j = (await zoomFetch(cfg, `/meetings/${encodeURIComponent(meetingId)}`)) as { start_url?: string };
  if (!j.start_url) throw new Error('Zoom did not return a host link.');
  return j.start_url;
}

/** The waiting-room settings Zoom actually applied to a meeting (account locks can override what was asked). */
export async function meetingRoomSettings(cfg: ServerConfig, meetingId: string) {
  const j = (await zoomFetch(cfg, `/meetings/${encodeURIComponent(meetingId)}`)) as {
    settings?: { waiting_room?: boolean; join_before_host?: boolean; jbh_time?: number };
  };
  return j.settings ?? {};
}

/** `localStart` is UAE time without offset, e.g. 2026-12-22T10:00:00. */
export async function createMeeting(
  cfg: ServerConfig,
  topic: string,
  localStart: string,
  minutes: number,
  /** The AI receptionist and the client can be in the call before the lawyer, so no waiting room. */
  openRoom = false,
  agenda = ''
): Promise<{ joinUrl: string; startUrl: string; id: string; uuid: string; aiSummary: boolean }> {
  const create = (aiSummary: boolean) =>
    zoomFetch(cfg, `/users/${encodeURIComponent(cfg.zoom.userId)}/meetings`, {
      method: 'POST',
      body: JSON.stringify({
        topic: topic.slice(0, 190),
        ...(agenda ? { agenda: agenda.slice(0, 2000) } : {}),
        type: 2,
        start_time: localStart,
        timezone: 'Asia/Dubai',
        duration: minutes,
        settings: {
          ...(openRoom
            ? { join_before_host: true, jbh_time: 0, waiting_room: false, mute_upon_entry: false }
            : { join_before_host: false, waiting_room: true, mute_upon_entry: true }),
          // AI Companion writes the summary for the host; it needs a paid Zoom plan.
          ...(aiSummary ? { auto_start_meeting_summary: true, who_will_receive_summary: 1 } : {}),
        },
      }),
    }) as Promise<{ join_url?: string; start_url?: string; id?: number; uuid?: string }>;
  let aiSummary = true;
  let j: { join_url?: string; start_url?: string; id?: number; uuid?: string };
  try {
    j = await create(true);
  } catch (e) {
    // 200: paid plans only, 3000: summaries switched off in the Zoom settings.
    if (![200, 3000].includes((e as { code?: number }).code ?? 0)) throw e;
    aiSummary = false;
    j = await create(false);
  }
  if (!j.join_url) throw new Error('Zoom did not return a meeting link.');
  return { joinUrl: j.join_url, startUrl: j.start_url ?? '', id: String(j.id ?? ''), uuid: j.uuid ?? '', aiSummary };
}

type Summary = { text: string; docUrl?: string };
const notFound = (e: unknown) => (e as { status?: number }).status === 404;

async function summaryOf(cfg: ServerConfig, uuid: string): Promise<Summary | null> {
  // Zoom wants UUIDs that start with "/" or contain "//" encoded twice.
  const id = uuid.startsWith('/') || uuid.includes('//') ? encodeURIComponent(encodeURIComponent(uuid)) : encodeURIComponent(uuid);
  try {
    const s = (await zoomFetch(cfg, `/meetings/${id}/meeting_summary`)) as {
      summary_content?: string;
      summary_overview?: string;
      next_steps?: string[];
      summary_doc_url?: string;
    };
    const text =
      s.summary_content?.trim() ||
      [s.summary_overview, ...(s.next_steps ?? []).map((n) => `- ${n}`)].filter(Boolean).join('\n').trim();
    return text ? { text, docUrl: s.summary_doc_url } : null;
  } catch (e) {
    if (notFound(e)) return null;
    throw e;
  }
}

/**
 * Zoom's AI Companion summary of a finished meeting, or null while there is none (yet).
 * The UUID from booking covers a one-off meeting and only needs meeting:read:summary:admin; the list of past
 * instances (meeting:read:list_past_instances:admin) is a fallback for meetings that were restarted.
 */
export async function meetingSummary(cfg: ServerConfig, meetingId: string, uuid?: string): Promise<Summary | null> {
  if (uuid) {
    const s = await summaryOf(cfg, uuid);
    if (s) return s;
  }
  let past: { meetings?: { uuid: string; start_time?: string }[] };
  try {
    past = (await zoomFetch(cfg, `/past_meetings/${encodeURIComponent(meetingId)}/instances`)) as typeof past;
  } catch (e) {
    if (notFound(e) || (uuid && (e as { code?: number }).code === 4711)) return null;
    throw e;
  }
  const latestFirst = [...(past.meetings ?? [])].sort((a, b) => (b.start_time ?? '').localeCompare(a.start_time ?? ''));
  for (const p of latestFirst) {
    if (p.uuid === uuid) continue;
    const s = await summaryOf(cfg, p.uuid);
    if (s) return s;
  }
  return null;
}
