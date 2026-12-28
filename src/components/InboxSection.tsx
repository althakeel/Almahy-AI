import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CalendarCheck,
  CheckCheck,
  ExternalLink,
  FileText,
  Hand,
  Inbox,
  Loader2,
  Paperclip,
  RotateCcw,
  Search,
  Send,
  Trash2,
  TriangleAlert,
  UserRound,
  Video,
} from 'lucide-react';
import { autopilotApi } from '../autopilot/client';
import { useLive, useLiveChat } from '../autopilot/live';
import type { Conversation, ConversationSummary, ConvMedia, ConvMessage, ConvStatus } from '../autopilot/types';
import type { TrainingStore } from '../training/store';

/** Only used while the live connection is down. */
const FALLBACK_POLL_MS = 3000;

export const STATUS_META: Record<ConvStatus, { label: string; cls: string }> = {
  ai: { label: 'AI handling', cls: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
  needs_staff: { label: 'Needs attention', cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
  staff: { label: 'Staff handling', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  booked: { label: 'Meeting booked', cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
};

const FILTERS: { id: 'all' | ConvStatus | 'test'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'needs_staff', label: 'Needs attention' },
  { id: 'ai', label: 'AI handling' },
  { id: 'staff', label: 'Staff' },
  { id: 'booked', label: 'Booked' },
  { id: 'test', label: 'Test chats' },
];

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const KIND_LABEL: Record<string, string> = {
  qa: 'Taught answer',
  document: 'From documents',
  ai: 'AI answer',
  escalated: 'Handed to lawyer',
  scheduling: 'Booking',
  unknown: 'Handed to lawyer',
  greeting: 'Greeting',
};

export function StatusBadge({ status }: { status: ConvStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${m.cls}`}>
      {m.label}
    </span>
  );
}

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return d.toLocaleDateString('en-GB', { weekday: 'long' });
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const AVATAR_COLORS = ['bg-emerald-600', 'bg-sky-600', 'bg-violet-600', 'bg-amber-600', 'bg-rose-600', 'bg-teal-600', 'bg-indigo-600'];

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials =
    name
      .replace(/\(.*?\)/g, '')
      .trim()
      .split(/\s+/)
      .filter((w) => /\p{L}/u.test(w[0] ?? ''))
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || '#';
  const color = AVATAR_COLORS[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full font-semibold text-white ${color}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  );
}

/** WhatsApp's chat wallpaper colour with a faint dotted texture. */
const WALLPAPER: React.CSSProperties = {
  backgroundColor: '#efeae2',
  backgroundImage: 'radial-gradient(rgba(0,0,0,0.045) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
};

/** Renders one WhatsApp conversation; shared by the Inbox and the Autopilot simulator. */
/** "2026-12-23T15:00" typed in the form is UAE time, whatever the computer's own time zone is. */
const uaeInputToIso = (v: string) => new Date(`${v}:00+04:00`).toISOString();
const uaeInputValue = (ms: number) => new Date(ms + 4 * 3600_000).toISOString().slice(0, 16);

/** The client asked for a call: the lawyer accepts or declines it. */
function CallApproval({ conv, ai, onDone }: { conv: Conversation; ai: boolean; onDone: (c: Conversation, approved: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const req = conv.approval;
  if (!req) return null;
  const by = new Date(req.expiresAt).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dubai' });
  const decide = async (decision: 'approve' | 'decline') => {
    setBusy(true);
    setError('');
    try {
      onDone(await autopilotApi.decideCall(conv.id, decision), decision === 'approve');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-violet-200 bg-violet-50 px-5 py-2 text-xs text-violet-900">
      <Video size={14} />
      <span className="min-w-0 flex-1">
        Call request {req.code}: {req.instant ? 'the client wants to talk now' : `for ${req.slot.label}`}. Waiting for{' '}
        <b>{conv.staffName}</b> to accept{ai ? `; at ${by} the AI receptionist takes the call.` : ` by ${by}.`}
        {error && <span className="ml-2 text-red-700">{error}</span>}
      </span>
      <button
        disabled={busy}
        onClick={() => void decide('approve')}
        className="cursor-pointer rounded-lg bg-violet-700 px-3 py-1.5 font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
      >
        Accept call
      </button>
      <button
        disabled={busy}
        onClick={() => void decide('decline')}
        className="cursor-pointer rounded-lg border border-violet-300 bg-white px-3 py-1.5 font-semibold text-violet-800 hover:bg-violet-100 disabled:opacity-50"
      >
        {ai ? 'AI takes it' : 'Decline'}
      </button>
    </div>
  );
}

function ZoomCallButton({ conv, aiDefault, onDone }: { conv: Conversation; aiDefault: boolean; onDone: (c: Conversation) => void }) {
  const [open, setOpen] = useState(false);
  const [aiChoice, setAi] = useState<boolean | null>(null);
  const ai = aiChoice ?? aiDefault;
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [at, setAt] = useState(() => uaeInputValue(Math.ceil((Date.now() + 3600_000) / 1800_000) * 1800_000));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const create = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await autopilotApi.startZoom(conv.id, when === 'now' ? null : uaeInputToIso(at), aiChoice ?? undefined));
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#008069] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#075e54]"
      >
        <Video size={13} /> Zoom call
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-80 rounded-xl bg-white p-4 text-left shadow-xl ring-1 ring-slate-200">
          <p className="text-sm font-bold text-slate-900">Zoom call with {conv.clientName || 'this client'}</p>
          <p className="mt-0.5 text-xs text-slate-500">The link is sent to the client on WhatsApp straight away.</p>

          <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
            {(['now', 'later'] as const).map((w) => (
              <button
                key={w}
                onClick={() => setWhen(w)}
                className={`cursor-pointer rounded-md py-1.5 ${when === w ? 'bg-white text-[#075e54] shadow-sm' : 'text-slate-500'}`}
              >
                {w === 'now' ? 'Start now' : 'Pick a time'}
              </button>
            ))}
          </div>
          {when === 'later' && (
            <label className="mt-3 block text-xs font-semibold text-slate-600">
              Date and time (UAE)
              <input
                type="datetime-local"
                value={at}
                onChange={(e) => setAt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-normal text-slate-800"
              />
            </label>
          )}

          <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg bg-[#e7f8f3] p-2.5 text-xs text-[#075e54]">
            <input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} className="mt-0.5 accent-[#008069]" />
            <span>
              <strong>AI receptionist joins and speaks to the client</strong>
              <br />
              It greets them, takes the case details and saves notes of the call.
            </span>
          </label>

          {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
          <button
            onClick={create}
            disabled={busy || (when === 'later' && !at)}
            className="btn-primary mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            {when === 'now' ? 'Start call and send link' : 'Book call and send link'}
          </button>
        </div>
      )}
    </div>
  );
}

function ChatMedia({ media }: { media: ConvMedia }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    let objectUrl = '';
    autopilotApi
      .file(media.id)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (alive) setUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [media.id]);

  if (failed) return <p className="mb-1 text-xs text-[#667781]">{media.name} (could not open)</p>;
  if (!url) return <p className="mb-1 text-xs text-[#667781]">Opening {media.name}…</p>;
  if (media.kind === 'image') {
    return <img src={url} alt={media.name} className="mb-1 max-h-64 w-full rounded-md object-contain" />;
  }
  if (media.kind === 'video') {
    return <video src={url} controls className="mb-1 max-h-64 w-full rounded-md" />;
  }
  return (
    <a href={url} download={media.name} className="mb-1 flex items-center gap-2 rounded-md bg-black/5 px-2 py-2 text-sm font-medium text-[#027eb5]">
      <FileText size={16} />
      <span className="truncate">{media.name}</span>
    </a>
  );
}

export function Thread({ messages, className = '' }: { messages: ConvMessage[]; className?: string }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  return (
    <div className={`overflow-y-auto px-[6%] py-4 ${className}`} style={WALLPAPER}>
      {messages.map((m, i) => {
        const prev = messages[i - 1];
        const newDay = !prev || new Date(prev.at).toDateString() !== new Date(m.at).toDateString();
        const divider = newDay && (
          <div className="my-3 flex justify-center">
            <span className="rounded-lg bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-wide text-[#54656f] shadow-xs">
              {dayLabel(m.at)}
            </span>
          </div>
        );

        if (m.from === 'system') {
          return (
            <React.Fragment key={m.id}>
              {divider}
              <div className="my-2 flex justify-center">
                <p
                  dir="auto"
                  className="max-w-[85%] whitespace-pre-wrap rounded-lg bg-[#ffeecd] px-3 py-1.5 text-center text-[11.5px] leading-snug text-[#54656f] shadow-xs"
                >
                  {m.text}
                </p>
              </div>
            </React.Fragment>
          );
        }

        const mine = m.from !== 'client';
        const sideOf = (x?: ConvMessage) => (!x || x.from === 'system' ? 'none' : x.from === 'client' ? 'in' : 'out');
        const firstOfRun = newDay || sideOf(prev) !== (mine ? 'out' : 'in');
        const failed = mine && m.delivered === false;
        return (
          <React.Fragment key={m.id}>
            {divider}
            <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${firstOfRun ? 'mt-3' : 'mt-0.5'}`}>
              <div className={`relative max-w-[75%] ${firstOfRun ? '' : mine ? 'mr-2' : 'ml-2'}`}>
                {firstOfRun && (
                  <span
                    aria-hidden
                    className={`absolute top-0 h-3 w-2 ${mine ? '-right-2 bg-[#d9fdd3]' : '-left-2 bg-white'}`}
                    style={{ clipPath: mine ? 'polygon(0 0, 100% 0, 0 100%)' : 'polygon(0 0, 100% 0, 100% 100%)' }}
                  />
                )}
                <div
                  className={`relative px-2.5 pb-2 pt-1.5 text-[14.2px] leading-[19px] text-[#111b21] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] ${
                    mine ? 'bg-[#d9fdd3]' : 'bg-white'
                  } ${firstOfRun ? (mine ? 'rounded-lg rounded-tr-none' : 'rounded-lg rounded-tl-none') : 'rounded-lg'}`}
                >
                  {mine && firstOfRun && (
                    <p
                      className={`mb-0.5 flex items-center gap-1 text-[12px] font-semibold ${
                        m.from === 'ai' ? 'text-[#027eb5]' : 'text-[#1fa855]'
                      }`}
                    >
                      {m.from === 'ai' ? <Bot size={12} /> : <UserRound size={12} />}
                      {m.from === 'ai' ? `AI${m.kind ? ` · ${KIND_LABEL[m.kind] ?? m.kind}` : ''}` : 'Staff'}
                    </p>
                  )}
                  {m.media && <ChatMedia media={m.media} />}
                  {(!m.media || m.text !== m.media.name) && (
                    <span dir="auto" className="whitespace-pre-wrap break-words">
                      {m.text}
                    </span>
                  )}
                  {/* Keeps room so the time never overlaps the last line, as in WhatsApp. */}
                  <span className={`inline-block ${mine ? 'w-[66px]' : 'w-[44px]'}`} aria-hidden />
                  <span className="absolute bottom-1 right-2 flex items-center gap-1 text-[11px] leading-none text-[#667781]">
                    {clock(m.at)}
                    {mine &&
                      (failed ? (
                        <TriangleAlert size={13} className="text-rose-600" />
                      ) : (
                        <CheckCheck size={15} className="text-[#53bdeb]" />
                      ))}
                  </span>
                </div>
                {m.note && (
                  <p className={`mt-0.5 px-1 text-[10.5px] ${mine ? 'text-right' : ''} ${failed ? 'font-semibold text-rose-600' : 'text-[#667781]'}`}>
                    {m.note}
                  </p>
                )}
              </div>
            </div>
          </React.Fragment>
        );
      })}
      <div ref={end} />
    </div>
  );
}

export function InboxSection({
  store,
  initialFilter = 'all',
}: {
  store: TrainingStore;
  initialFilter?: (typeof FILTERS)[number]['id'];
}) {
  const [list, setList] = useState<ConversationSummary[]>([]);
  const [loadError, setLoadError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>(initialFilter);
  useEffect(() => setFilter(initialFilter), [initialFilter]);
  const [lawyer, setLawyer] = useState('all');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [conv, setConv] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState('');
  const [learn, setLearn] = useState(store.data.settings.autoLearn);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const refreshList = () =>
    autopilotApi
      .conversations()
      .then((l) => {
        setList(l);
        setLoadError('');
      })
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setLoaded(true));

  const live = useLive((e) => {
    if (e.type === 'conversations') {
      setList(e.conversations);
      setLoadError('');
      setLoaded(true);
    } else if (e.type === 'conversation' && e.id === selected) {
      if (!e.conversation) {
        setSelected(null);
        setConv(null);
        return;
      }
      setConv(e.conversation);
      if (e.conversation.unread) autopilotApi.markSeen(e.id).catch(() => undefined);
    }
  });
  useLiveChat(selected);

  useEffect(() => {
    refreshList();
  }, []);

  useEffect(() => {
    if (live) return;
    const t = setInterval(refreshList, FALLBACK_POLL_MS);
    return () => clearInterval(t);
  }, [live]);

  useEffect(() => {
    setFile(null);
    setDraft('');
    if (!selected) return;
    let alive = true;
    autopilotApi
      .conversation(selected)
      .then((c) => alive && setConv((cur) => (cur?.id === c.id && cur.lastAt > c.lastAt ? cur : c)))
      .catch(() => undefined);
    autopilotApi.markSeen(selected).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [selected]);

  useEffect(() => {
    if (live || !selected) return;
    let alive = true;
    const t = setInterval(() => {
      autopilotApi
        .conversation(selected)
        .then((c) => alive && setConv(c))
        .catch(() => undefined);
    }, FALLBACK_POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [live, selected]);

  const lawyers = useMemo(() => {
    const names = new Set<string>();
    for (const r of store.data.whatsappRoutes ?? []) if (r.enabled && r.staffName) names.add(r.staffName);
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [store.data.whatsappRoutes]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const byLawyer = lawyers.includes(lawyer) ? lawyer : '';
    return list.filter((c) => {
      if (filter === 'test' ? !c.test : filter !== 'all' && c.status !== filter) return false;
      if (byLawyer && c.staffName !== byLawyer) return false;
      if (!term) return true;
      return [c.clientName, c.clientPhone, c.lastText, c.staffName, c.lineLabel].some((x) =>
        x?.toLowerCase().includes(term)
      );
    });
  }, [list, filter, lawyer, lawyers, q]);

  const counts = useMemo(
    () => ({
      needs: list.filter((c) => c.status === 'needs_staff').length,
      unread: list.reduce((n, c) => n + c.unread, 0),
    }),
    [list]
  );

  const send = async () => {
    if (!conv || (!draft.trim() && !file)) return;
    setSending(true);
    setNotice('');
    try {
      if (file) {
        setConv(await autopilotApi.sendFile(conv.id, file, draft.trim()));
        setFile(null);
        setDraft('');
      } else {
        const r = await autopilotApi.reply(conv.id, draft, learn);
        setConv(r.conversation);
        setDraft('');
        if (r.learned.saved) setNotice('Saved as a general answer. The AI will reuse it for similar questions.');
        else if (r.learned.reason) setNotice(r.learned.reason);
      }
      refreshList();
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const setMode = async (mode: 'ai' | 'staff') => {
    if (!conv) return;
    try {
      setConv(await autopilotApi.setMode(conv.id, mode));
      refreshList();
    } catch (e) {
      setNotice((e as Error).message);
    }
  };

  const remove = async () => {
    if (!conv || !window.confirm('Delete this conversation from the inbox?')) return;
    await autopilotApi.remove(conv.id).catch(() => undefined);
    setSelected(null);
    setConv(null);
    refreshList();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">WhatsApp chats</h1>
          <p className="text-[13px] text-slate-500">
            The AI answers every client. Reply yourself at any time; the AI stays quiet until you hand the chat back.
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="rounded-md bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-800 ring-1 ring-amber-200">
            {counts.needs} need attention
          </span>
          <span className="rounded-md bg-white px-2.5 py-1.5 font-semibold text-slate-600 ring-1 ring-slate-200">
            {counts.unread} unread
          </span>
        </div>
      </div>

      {loadError && (
        <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">{loadError}</p>
      )}

      {/* Fills the window like WhatsApp Web; only the chat list and the open chat scroll. */}
      <div className="grid min-h-[560px] min-w-0 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 lg:h-[calc(100vh-150px)] lg:grid-cols-[minmax(280px,32%)_minmax(0,1fr)]">
        {/* List */}
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden border-b border-[#e9edef] lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between bg-[#f0f2f5] px-4 py-2.5">
            <span className="text-[15px] font-bold text-[#111b21]">Chats</span>
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#667781]">
              <span className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-[#25d366]' : 'bg-slate-300'}`} />
              {live ? 'Live · ' : ''}
              {list.length} conversations
            </span>
          </div>
          <div className="space-y-2 border-b border-[#e9edef] px-3 py-2">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#54656f]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search or start a new chat"
                className="w-full rounded-lg bg-[#f0f2f5] py-[7px] pl-10 pr-3 text-sm text-[#111b21] outline-none placeholder:text-[#667781] focus:bg-white focus:ring-1 focus:ring-[#00a884]"
              />
            </div>
            {lawyers.length > 0 && (
            <label className="flex min-w-0 items-center gap-2 text-[12px] text-[#54656f]">
              Lawyer
              <select
                value={lawyers.includes(lawyer) ? lawyer : 'all'}
                onChange={(e) => setLawyer(e.target.value)}
                className="min-w-0 w-full max-w-full flex-1 rounded-lg border border-[#e9edef] bg-white px-2 py-1.5 text-[12.5px] text-[#111b21]"
              >
                <option value="all">All lawyers ({list.filter((c) => !c.test).length} chats)</option>
                {lawyers.map((name) => (
                  <option key={name} value={name}>
                    {name} ({list.filter((c) => c.staffName === name && !c.test).length})
                  </option>
                ))}
              </select>
            </label>
            )}
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    filter === f.id ? 'bg-[#e7fce3] text-[#008069]' : 'bg-[#f0f2f5] text-[#54656f] hover:bg-[#e9edef]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[560px] min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto lg:max-h-none">
            {!loaded && (
              <p className="flex items-center gap-2 p-5 text-sm text-slate-400">
                <Loader2 size={14} className="animate-spin" /> Loading conversations
              </p>
            )}
            {loaded && shown.length === 0 && (
              <div className="p-6 text-center text-sm text-slate-500">
                <Inbox className="mx-auto mb-2 text-slate-300" />
                {list.length === 0
                  ? 'No conversations yet. They appear here as soon as a client writes on WhatsApp, or when you send a test message from the Autopilot page.'
                  : 'Nothing matches this filter.'}
              </div>
            )}
            {shown.map((c) => {
              const name = c.clientName || `+${c.clientPhone}`;
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelected(c.id);
                    setNotice('');
                  }}
                  className={`flex w-full min-w-0 max-w-full cursor-pointer items-center gap-3 overflow-hidden pl-3 text-left transition ${
                    selected === c.id ? 'bg-[#f0f2f5]' : 'hover:bg-[#f5f6f6]'
                  }`}
                >
                  <Avatar name={name} size={46} />
                  <div className="min-w-0 flex-1 border-b border-[#e9edef] py-2.5 pr-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[15.5px] text-[#111b21]">
                        {name}
                        {c.test && <span className="ml-1.5 text-[10px] font-semibold text-[#667781]">TEST</span>}
                      </span>
                      <span className={`shrink-0 text-[11.5px] ${c.unread > 0 ? 'font-semibold text-[#00a884]' : 'text-[#667781]'}`}>
                        {timeAgo(c.lastAt)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <p dir="auto" className="flex min-w-0 flex-1 items-center gap-1 truncate text-[13.5px] text-[#667781]">
                        {c.lastFrom !== 'client' && c.lastFrom !== 'system' && (
                          c.lastDelivered === false ? (
                            <TriangleAlert size={14} className="shrink-0 text-rose-600" />
                          ) : (
                            <CheckCheck size={15} className="shrink-0 text-[#53bdeb]" />
                          )
                        )}
                        <span className="truncate">
                          {c.lastFrom === 'ai' ? 'AI: ' : c.lastFrom === 'staff' ? 'You: ' : ''}
                          {c.lastText}
                        </span>
                      </p>
                      {c.unread > 0 && (
                        <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-[#25d366] px-1.5 text-[11px] font-bold text-white">
                          {c.unread}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge status={c.status} />
                      {lawyers.includes(c.staffName) && (
                        <>
                          <span className="truncate text-[10.5px] text-[#667781]">{c.staffName}</span>
                          {c.staffAlert === 'sent' && <span className="shrink-0 text-[10.5px] font-medium text-[#008069]">Alert sent</span>}
                          {c.staffAlert === 'missed' && <span className="shrink-0 text-[10.5px] font-medium text-amber-700">Alert not sent</span>}
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Thread */}
        {!conv ? (
          <div className="hidden place-items-center border-b-[6px] border-[#25d366] bg-[#f0f2f5] p-10 text-center lg:grid">
            <div>
              <Inbox className="mx-auto mb-4 text-[#8696a0]" size={44} />
              <p className="text-2xl font-light text-[#41525d]">Almahy WhatsApp</p>
              <p className="mt-2 text-sm text-[#667781]">Select a chat to read it, reply, or take over from the AI.</p>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f0f2f5] px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={conv.clientName || `+${conv.clientPhone}`} size={40} />
                <div className="min-w-0">
                  <p className="truncate text-[15.5px] text-[#111b21]">
                    {conv.clientName || 'Client'}{' '}
                    {conv.clientPhone && <span className="text-[13px] text-[#667781]">+{conv.clientPhone}</span>}
                  </p>
                  {conv.clientCheck?.status === 'verified' && (
                    <p className="truncate text-[12.5px] font-medium text-[#008069]">
                      Verified client {conv.clientCheck.code} · {conv.clientCheck.label}
                    </p>
                  )}
                  {lawyers.includes(conv.staffName) && (
                    <p className="truncate text-[12.5px] text-[#667781]">
                      {conv.lineLabel} · {conv.staffName}
                      {conv.staffRole ? ` (${conv.staffRole})` : ''}
                      {conv.staffPhone?.trim() ? ` · WhatsApp +${conv.staffPhone.replace(/\D/g, '')}` : ''}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={conv.status} />
                {conv.source === 'relevance' ? (
                  conv.externalUrl && (
                    <a
                      href={conv.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Open in Relevance <ExternalLink size={12} />
                    </a>
                  )
                ) : conv.mode === 'ai' ? (
                  <button
                    onClick={() => setMode('staff')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Hand size={13} /> Take over
                  </button>
                ) : (
                  <button
                    onClick={() => setMode('ai')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
                  >
                    <RotateCcw size={13} /> Hand back to AI
                  </button>
                )}
                {conv.source !== 'relevance' && (
                  <ZoomCallButton
                    conv={conv}
                    aiDefault={store.data.settings.zoomVoiceAgent}
                    onDone={(c) => {
                      setConv(c);
                      refreshList();
                      setNotice('Zoom call created. The link was sent to the client on WhatsApp.');
                    }}
                  />
                )}
                <button
                  onClick={remove}
                  title="Delete conversation"
                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            {conv.approval ? (
              <CallApproval
                conv={conv}
                ai={store.data.settings.zoomVoiceAgent}
                onDone={(c, approved) => {
                  setConv(c);
                  refreshList();
                  setNotice(
                    approved
                      ? 'Call accepted. The Zoom link was sent to the client.'
                      : c.status === 'booked'
                      ? 'The AI receptionist takes this call. The Zoom link was sent to the client.'
                      : 'Call declined. The client was told our team will contact them.'
                  );
                }}
              />
            ) : conv.status === 'needs_staff' && (
              <p className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800">
                <TriangleAlert size={14} /> The client was told their lawyer will follow up. Reply here or call them.
              </p>
            )}
            {conv.status === 'booked' && (
              <p className="flex items-center gap-2 border-b border-sky-200 bg-sky-50 px-5 py-2 text-xs text-sky-800">
                <CalendarCheck size={14} /> A Zoom meeting is booked. The link is in the chat.
              </p>
            )}

            <Thread messages={conv.messages} className="max-h-[520px] min-h-[320px] flex-1 lg:max-h-none lg:min-h-0" />

            {conv.source === 'relevance' ? (
              <p className="bg-[#f0f2f5] px-5 py-3 text-xs text-[#667781]">
                Answered automatically by your Relevance AI agent on WhatsApp. To write to this client yourself, use WhatsApp or
                open the chat in Relevance.
              </p>
            ) : (
              <div className="bg-[#f0f2f5] px-3 py-2.5">
                {file && (
                  <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs text-[#111b21]">
                    <span className="truncate">{file.name}</span>
                    <button type="button" onClick={() => setFile(null)} className="cursor-pointer font-semibold text-[#667781]">
                      Remove
                    </button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,application/pdf,.pdf,.mp4"
                    className="hidden"
                    onChange={(e) => {
                      const next = e.target.files?.[0] ?? null;
                      e.target.value = '';
                      if (!next) return;
                      if (next.size > 20 * 1024 * 1024) {
                        setNotice('That file is larger than 20 MB.');
                        return;
                      }
                      setFile(next);
                      setNotice('');
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    title="Send a photo, video or PDF"
                    className="grid h-[42px] w-[42px] shrink-0 cursor-pointer place-items-center rounded-full bg-white text-[#54656f] hover:bg-[#e9edef]"
                  >
                    <Paperclip size={18} />
                  </button>
                  <textarea
                    dir="auto"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      // Enter sends and Shift+Enter starts a new line, as in WhatsApp.
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        send();
                      }
                    }}
                    rows={1}
                    placeholder={file ? 'Add a caption (optional)' : conv.mode === 'ai' ? 'Type a message (sending takes over from the AI)' : 'Type a message'}
                    className="max-h-32 min-h-[42px] flex-1 resize-none rounded-lg bg-white px-3.5 py-2.5 text-[15px] text-[#111b21] outline-none placeholder:text-[#667781]"
                  />
                  <button
                    onClick={send}
                    disabled={sending || (!draft.trim() && !file)}
                    title="Send"
                    className="grid h-[42px] w-[42px] shrink-0 cursor-pointer place-items-center rounded-full bg-[#00a884] text-white transition hover:bg-[#008f6f] disabled:cursor-not-allowed disabled:bg-[#8696a0]"
                  >
                    {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  </button>
                </div>
                {file ? (
                  <p className="mt-2 px-1 text-[11.5px] text-[#54656f]">Photos, videos and PDFs up to 20 MB are sent on WhatsApp.</p>
                ) : (
                  <label className="mt-2 flex items-center gap-2 px-1 text-[11.5px] text-[#54656f]">
                    <input
                      type="checkbox"
                      checked={learn}
                      onChange={(e) => setLearn(e.target.checked)}
                      className="accent-[#00a884]"
                    />
                    Let the AI learn this answer (skipped automatically if it contains private details)
                  </label>
                )}
                {notice && <p className="mt-1.5 px-1 text-xs text-[#54656f]">{notice}</p>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
