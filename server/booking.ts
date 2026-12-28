import type { AssistantSettings, Lang } from '../src/training/store';
import type { Slot } from '../src/autopilot/types';
import type { BusyRange } from './google';

/** The UAE has no daylight saving, so UAE time is always UTC+4. */
const UAE_OFFSET_MS = 4 * 3600_000;
const MIN_NOTICE_MS = 2 * 3600_000;

const parseHm = (s: string, fallback: number) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
};

/** "2026-12-22T10:00:00" in UAE time, for Zoom and Google Calendar. */
export function uaeLocalIso(ms: number): string {
  return new Date(ms + UAE_OFFSET_MS).toISOString().slice(0, 19);
}

export function slotLabel(ms: number, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'AR' ? 'ar-AE' : 'en-GB', {
    timeZone: 'Asia/Dubai',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(ms));
}

/** Range of time to ask the calendar about. */
export function searchWindow(s: AssistantSettings, now = Date.now()) {
  return { from: new Date(now), to: new Date(now + (s.bookingDaysAhead + 1) * 86400_000) };
}

/** Up to `count` free slots, spread over different days like a person would offer them. */
export function findSlots(
  s: AssistantSettings,
  busy: BusyRange[],
  lang: Lang,
  now = Date.now(),
  count = 3
): Slot[] {
  const startMin = parseHm(s.bookingStart, 9 * 60);
  const endMin = parseHm(s.bookingEnd, 17 * 60);
  const step = Math.max(15, s.slotMinutes || 30);
  const uaeNow = new Date(now + UAE_OFFSET_MS);
  const days: number[][] = [];

  for (let d = 0; d <= s.bookingDaysAhead; d++) {
    const midnightUtc =
      Date.UTC(uaeNow.getUTCFullYear(), uaeNow.getUTCMonth(), uaeNow.getUTCDate() + d) - UAE_OFFSET_MS;
    const weekday = new Date(midnightUtc + UAE_OFFSET_MS).getUTCDay();
    if (!s.bookingDays.includes(weekday)) continue;
    const free: number[] = [];
    for (let m = startMin; m + step <= endMin; m += step) {
      const start = midnightUtc + m * 60_000;
      const end = start + step * 60_000;
      if (start < now + MIN_NOTICE_MS) continue;
      if (busy.some((b) => start < b.end && end > b.start)) continue;
      free.push(start);
    }
    if (free.length) days.push(free);
  }

  // Earliest time on the first day, then an afternoon and a late-morning option, as a receptionist would offer.
  const span = endMin - startMin;
  const targets = [0, 0.6, 0.3].map((f) => startMin + Math.round(f * span));
  const picked: number[] = [];
  days.forEach((free, i) => {
    if (picked.length >= count) return;
    const dayStart = free[0] - (((free[0] + UAE_OFFSET_MS) / 60_000) % 1440) * 60_000;
    const target = dayStart + targets[i % targets.length] * 60_000;
    const best = i === 0 ? free[0] : free.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
    picked.push(best);
  });
  for (const free of days) {
    for (const t of free) {
      if (picked.length >= count) break;
      if (!picked.includes(t)) picked.push(t);
    }
  }
  return picked
    .sort((a, b) => a - b)
    .map((t) => ({
      start: new Date(t).toISOString(),
      end: new Date(t + step * 60_000).toISOString(),
      label: slotLabel(t, lang),
    }));
}

const ORDINALS: [RegExp, number][] = [
  [/\b(the )?(first|1st)( one| option| time)?\b|(^|\s)(الاول|الأول|الخيار الاول|الخيار الأول)(\s|$)/i, 0],
  [/\b(the )?(second|2nd)( one| option| time)?\b|(^|\s)(الثاني|الخيار الثاني)(\s|$)/i, 1],
  [/\b(the )?(third|3rd)( one| option| time)?\b|(^|\s)(الثالث|الخيار الثالث)(\s|$)/i, 2],
];

/** Did the client pick one of the offered times? Accepts "2", "٢", "option 2", "the second one", "الثاني". */
export function pickSlot(text: string, slots: Slot[]): Slot | undefined {
  const t = text
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .toLowerCase();
  const num = /^(?:option|no\.?|number|رقم|خيار)?\s*([1-9])\s*[.)!]?\s*$/i.exec(t) ?? /^([1-9])\b/.exec(t);
  if (num) return slots[Number(num[1]) - 1];
  if (t.length <= 40) {
    for (const [rx, i] of ORDINALS) if (rx.test(t)) return slots[i];
  }
  // "Wednesday", "the 23rd", "الأربعاء": fine when exactly one offered time is on that day.
  const onDay = slots.filter((s) => namesDay(t, s));
  return onDay.length === 1 ? onDay[0] : undefined;
}

const WEEKDAYS: RegExp[] = [
  /\bsun(day)?\b|الأحد|الاحد/,
  /\bmon(day)?\b|الإثنين|الاثنين/,
  /\btue(s|sday)?\b|الثلاثاء/,
  /\bwed(nesday)?\b|الأربعاء|الاربعاء/,
  /\bthu(rs|rsday)?\b|الخميس/,
  /\bfri(day)?\b|الجمعة/,
  /\bsat(urday)?\b|السبت/,
];

function namesDay(t: string, slot: Slot): boolean {
  const d = new Date(Date.parse(slot.start) + UAE_OFFSET_MS);
  // "Thursday 5pm" is a different time, not the Thursday 2 pm we offered.
  const time = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/.exec(t);
  if (time) {
    let h = Number(time[1] ?? time[4]);
    const m = Number(time[2] ?? time[5] ?? 0);
    if (time[3] === 'pm' && h < 12) h += 12;
    if (time[3] === 'am' && h === 12) h = 0;
    if (h !== d.getUTCHours() || m !== d.getUTCMinutes()) return false;
  }
  if (WEEKDAYS[d.getUTCDay()].test(t)) return true;
  return new RegExp(`(^|\\D)${d.getUTCDate()}(st|nd|rd|th)?(?!\\d|\\s*(:|am|pm|ص|م))`).test(t);
}

/** The client named a day or a time instead of picking a number. */
export function mentionsDayOrTime(text: string): boolean {
  const t = text.toLowerCase();
  return (
    WEEKDAYS.some((rx) => rx.test(t)) ||
    /\b(today|tomorrow|morning|afternoon|evening)\b|اليوم|غدا|غداً|بكرة|الصبح|صباح|مساء|العصر/.test(t) ||
    /\b\d{1,2}(:\d{2})?\s*(am|pm)\b|\b\d{1,2}:\d{2}\b|\b\d{1,2}(st|nd|rd|th)\b/.test(t)
  );
}

/** "Now", "right now", "asap", "الحين": the client wants to talk immediately. */
export function asksForNow(text: string): boolean {
  return /\b(right now|now|asap|immediately|straight away|right away)\b|الآن|الان|حالا|حالاً|الحين|فورا|فوراً|هلأ/i.test(text);
}

/** A call starting in about two minutes; `inHours` says whether it falls inside bookable working hours. */
export function instantSlot(s: AssistantSettings, lang: Lang, now = Date.now()): { slot: Slot; inHours: boolean } {
  const start = Math.ceil((now + 2 * 60_000) / 60_000) * 60_000;
  const minutes = Math.max(15, s.slotMinutes || 30);
  const uae = new Date(start + UAE_OFFSET_MS);
  const minute = uae.getUTCHours() * 60 + uae.getUTCMinutes();
  const inHours =
    s.bookingDays.includes(uae.getUTCDay()) &&
    minute >= parseHm(s.bookingStart, 9 * 60) &&
    minute + minutes <= parseHm(s.bookingEnd, 17 * 60);
  const time = new Intl.DateTimeFormat(lang === 'AR' ? 'ar-AE' : 'en-GB', {
    timeZone: 'Asia/Dubai',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(start));
  return {
    slot: {
      start: new Date(start).toISOString(),
      end: new Date(start + minutes * 60_000).toISOString(),
      label: lang === 'AR' ? `الآن (${time})` : `now (${time})`,
    },
    inHours,
  };
}

export function offerText(slots: Slot[], lang: Lang): string {
  const list = slots.map((s, i) => `${i + 1}. ${s.label}`).join('\n');
  return lang === 'AR'
    ? `هذه المواعيد المتاحة لاجتماعك مع فريقنا (بتوقيت الإمارات):\n${list}\n\nيرجى الرد برقم الموعد المناسب، أو اقتراح وقت آخر.`
    : `Here are the available times for a meeting with our team (UAE time):\n${list}\n\nPlease reply with the number that suits you, or suggest another time.`;
}

export function confirmText(slot: Slot, joinUrl: string, lang: Lang, receptionist = ''): string {
  if (receptionist) {
    return lang === 'AR'
      ? `تم تأكيد اجتماعك مع فريقنا يوم ${slot.label} (بتوقيت الإمارات).\nرابط الاجتماع عبر Zoom:\n${joinUrl}\n\n${receptionist} إذا احتجت إلى تغيير الموعد، يرجى إعلامنا.`
      : `Your meeting with our team is confirmed for ${slot.label} (UAE time).\nZoom link:\n${joinUrl}\n\n${receptionist} If you need to change the time, just let us know.`;
  }
  return lang === 'AR'
    ? `تم تأكيد اجتماعك مع فريقنا يوم ${slot.label} (بتوقيت الإمارات).\nرابط الاجتماع عبر Zoom:\n${joinUrl}\n\nسينضم إليك أحد أعضاء فريقنا في الموعد. إذا احتجت إلى تغيير الموعد، يرجى إعلامنا.`
    : `Your meeting with our team is confirmed for ${slot.label} (UAE time).\nZoom link:\n${joinUrl}\n\nA member of our team will join you at that time. If you need to change it, just let us know.`;
}
