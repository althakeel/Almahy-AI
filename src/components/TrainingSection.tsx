import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  MessageCircle,
  ClipboardCheck,
  Download,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  Send,
  Upload,
  Copy,
  FileText,
  ShieldAlert,
  Sparkles,
  AlertCircle,
  Lightbulb,
  CheckCircle2,
  Loader2,
  Plug,
  ChevronDown,
  ChevronUp,
  Languages,
  MessagesSquare,
  BookMarked,
} from 'lucide-react';
import {
  askAssistantAi,
  callAiModel,
  getAiStatus,
  listRelevanceAgents,
  syncRelevanceAgent,
} from '../training/ai';
import type { AiStatus, ChatTurn, RelevanceAgentSummary } from '../training/ai';
import { ACCEPT, importFile } from '../training/fileReader';
import type { FileImport } from '../training/fileReader';
import {
  AiProvider,
  CATEGORIES,
  Decision,
  Lang,
  TrainingData,
  TrainingStore,
  askAssistant,
  buildQaCsv,
  buildSystemPrompt,
  clientConcepts,
  computeReadiness,
  lexiconFor,
} from '../training/store';
import { COVERAGE, conceptLabel, detectStyle } from '../training/language';

export type TrainTab = 'teach' | 'test' | 'review' | 'export';

interface Props {
  store: TrainingStore;
  tab: TrainTab;
  onTabChange: (t: TrainTab) => void;
}

interface Prefill {
  question: string;
  answer: string;
  lang: Lang;
  fromCorrectionId?: string;
}

const inputCls =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/15';
const labelCls = 'mb-1.5 block text-xs font-bold text-slate-700';

function download(filename: string, text: string, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const hasArabic = (s: string) => /[\u0600-\u06FF]/.test(s);

const splitLines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);

/* ------------------------------------------------------------------ */

export const TrainingSection: React.FC<Props> = ({ store, tab, onTabChange }) => {
  const { data } = store;
  const readiness = useMemo(() => computeReadiness(data), [data]);
  const newCorrections = data.corrections.filter((c) => c.status === 'new').length;
  const [prefill, setPrefill] = useState<Prefill | null>(null);

  const teachThis = (p: Prefill) => {
    setPrefill(p);
    onTabChange('teach');
  };

  const tabs: { id: TrainTab; num: string; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'teach', num: '1', label: 'Teach', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'test', num: '2', label: 'Test', icon: <MessageCircle className="h-4 w-4" /> },
    {
      id: 'review',
      num: '3',
      label: 'Review corrections',
      icon: <ClipboardCheck className="h-4 w-4" />,
      badge: newCorrections || undefined,
    },
    { id: 'export', num: '4', label: 'Send to Relevance AI', icon: <Download className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <span className="eyebrow">02 / Train AI</span>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Train your Almahy assistant
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Teach it your answers, tone and rules. Test it the way a client would. Fix what it gets
            wrong. Then send the training pack to Relevance AI.
          </p>
        </div>

        <div className="grad-card w-full rounded-2xl p-5 sm:w-80">
          <div className="relative z-10">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                Training readiness
              </span>
              <span className="text-3xl font-black">{readiness.score}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${readiness.score}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-white/85">
              {readiness.score >= 90
                ? 'Ready to hand over to Relevance AI.'
                : `Next: ${
                    readiness.items.find((i) => i.progress < 1)?.label ?? 'Review everything'
                  }`}
            </p>
          </div>
        </div>
      </div>

      {/* Step tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onTabChange(t.id)}
              className={`inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? 'border-indigo-200 bg-indigo-100 text-indigo-700 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
              }`}
            >
              <span
                className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${
                  active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {t.num}
              </span>
              {t.icon}
              {t.label}
              {t.badge !== undefined && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-800">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === 'teach' && (
        <TeachTab store={store} prefill={prefill} clearPrefill={() => setPrefill(null)} />
      )}
      {tab === 'test' && <TestTab store={store} onTeach={teachThis} />}
      {tab === 'review' && <ReviewTab store={store} onTeach={teachThis} />}
      {tab === 'export' && <ExportTab store={store} />}
    </div>
  );
};

/* ================================================================== */
/* TEACH                                                               */
/* ================================================================== */

const TeachTab: React.FC<{
  store: TrainingStore;
  prefill: Prefill | null;
  clearPrefill: () => void;
}> = ({ store, prefill, clearPrefill }) => {
  const { data } = store;
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const [lang, setLang] = useState<Lang>('EN');
  const [cat, setCat] = useState(CATEGORIES[0]);
  const [aliasText, setAliasText] = useState('');
  const [translation, setTranslation] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [search, setSearch] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editQ, setEditQ] = useState('');
  const [editA, setEditA] = useState('');
  const [editAlias, setEditAlias] = useState('');
  const [editTrans, setEditTrans] = useState('');
  const [editFollow, setEditFollow] = useState('');
  const [fromCorrection, setFromCorrection] = useState<string | undefined>();
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefill) {
      setQ(prefill.question);
      setA(prefill.answer);
      setLang(prefill.lang);
      setFromCorrection(prefill.fromCorrectionId);
      clearPrefill();
      setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
    }
  }, [prefill, clearPrefill]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim() || !a.trim()) return;
    const aliases = splitLines(aliasText);
    store.addQA({
      question: q.trim(),
      answer: a.trim(),
      lang,
      category: cat,
      aliases: aliases.length ? aliases : undefined,
      translation: translation.trim() || undefined,
      followUp: followUp.trim() || undefined,
    });
    if (fromCorrection) {
      store.resolveCorrection(fromCorrection, 'learned');
      setFromCorrection(undefined);
    }
    setQ('');
    setA('');
    setAliasText('');
    setTranslation('');
    setFollowUp('');
  };

  const filtered = data.qas.filter((x) => {
    const s = search.trim().toLowerCase();
    return !s || x.question.toLowerCase().includes(s) || x.answer.toLowerCase().includes(s);
  });
  const sampleCount = data.qas.filter((x) => x.sample).length;

  return (
    <div className="space-y-6">
      <WhatsAppRoutingCard store={store} />
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* LEFT: Q&A */}
      <div className="space-y-6 xl:col-span-7">
        <div ref={formRef} className="soft-card p-6">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
              <Lightbulb className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Teach a question and answer</h2>
              <p className="text-xs text-slate-500">
                Write it the way a client would ask it, and the way you want the answer given.
              </p>
            </div>
          </div>

          {fromCorrection && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
              <AlertCircle className="h-4 w-4" /> Filled in from a lawyer correction. Check the
              question, then save.
            </div>
          )}

          <form onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <label className={labelCls}>Client question</label>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                dir={hasArabic(q) ? 'rtl' : 'ltr'}
                placeholder="e.g. When is my next hearing?"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Approved answer</label>
              <textarea
                value={a}
                onChange={(e) => setA(e.target.value)}
                dir={hasArabic(a) ? 'rtl' : 'ltr'}
                rows={4}
                placeholder="Write the exact answer the AI is allowed to give."
                className={inputCls}
              />
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/60">
              <button
                type="button"
                onClick={() => setShowMore((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold text-slate-700"
              >
                <span>
                  More detail: other ways to ask, answer in the other language, follow-up question
                  {(aliasText.trim() || translation.trim() || followUp.trim()) && (
                    <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] text-indigo-700">
                      filled in
                    </span>
                  )}
                </span>
                {showMore ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showMore && (
                <div className="space-y-3.5 border-t border-slate-200 p-3.5">
                  <div>
                    <label className={labelCls}>Other ways clients ask this (one per line)</label>
                    <textarea
                      value={aliasText}
                      onChange={(e) => setAliasText(e.target.value)}
                      dir="auto"
                      rows={3}
                      placeholder={'Arabic, Manglish, Arabizi, slang or short forms. For example:\ninvoice engane pay cheyyum?\nkif adfa3 el fatora\nكيف أسدد الفاتورة'}
                      className={inputCls}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      The AI already understands common words in several languages and spelling
                      mistakes. Add phrasings here for anything unusual that your clients really
                      write.
                    </p>
                  </div>
                  <div>
                    <label className={labelCls}>
                      Same answer in {lang === 'EN' ? 'Arabic' : 'English'} (optional)
                    </label>
                    <textarea
                      value={translation}
                      onChange={(e) => setTranslation(e.target.value)}
                      dir={lang === 'EN' ? 'rtl' : 'ltr'}
                      rows={3}
                      placeholder={
                        lang === 'EN'
                          ? 'The approved answer in Arabic, used when the client writes Arabic.'
                          : 'The approved answer in English, used when the client writes English.'
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Follow-up question (optional)</label>
                    <input
                      value={followUp}
                      onChange={(e) => setFollowUp(e.target.value)}
                      dir="auto"
                      placeholder="e.g. Would you like me to book the consultation for you?"
                      className={inputCls}
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Added after the answer, the way a person keeps the conversation going.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className={labelCls}>Language</label>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
                  {(['EN', 'AR'] as Lang[]).map((l) => (
                    <button
                      type="button"
                      key={l}
                      onClick={() => setLang(l)}
                      className={`cursor-pointer rounded-lg px-4 py-1.5 transition ${
                        lang === l ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      {l === 'EN' ? 'English' : 'العربية'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="min-w-[160px] flex-1">
                <label className={labelCls}>Topic</label>
                <select value={cat} onChange={(e) => setCat(e.target.value)} className={inputCls}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={!q.trim() || !a.trim()}
                className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
              >
                <Plus className="h-4 w-4" /> Save to AI
              </button>
            </div>
          </form>
        </div>

        <div className="soft-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black text-slate-900">
              What the AI knows{' '}
              <span className="ml-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                {data.qas.length}
              </span>
            </h2>
            <div className="flex items-center gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
              />
              {sampleCount > 0 && (
                <button
                  onClick={store.removeSamples}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:border-rose-300 hover:text-rose-600"
                >
                  Remove {sampleCount} samples
                </button>
              )}
            </div>
          </div>

          {sampleCount > 0 && (
            <p className="mt-3 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-xs leading-relaxed text-indigo-800">
              Entries marked <b>Sample</b> are examples only. They do not count towards readiness and
              are not exported. Edit them with your real answers or remove them.
            </p>
          )}

          <div className="mt-4 space-y-3">
            {filtered.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                Nothing here yet. Add your first question above.
              </div>
            )}
            {filtered.map((item) => {
              const editing = editId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                        {item.category}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-600">
                        {item.lang}
                      </span>
                      {item.sample && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                          Sample
                        </span>
                      )}
                      {(item.aliases?.length ?? 0) > 0 && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          +{item.aliases?.length} ways to ask
                        </span>
                      )}
                      {item.translation?.trim() && (
                        <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
                          {item.lang === 'EN' ? 'Arabic' : 'English'} answer added
                        </span>
                      )}
                      {item.followUp?.trim() && (
                        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-800">
                          Follow-up
                        </span>
                      )}
                    </div>
                    {!editing && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditId(item.id);
                            setEditQ(item.question);
                            setEditA(item.answer);
                            setEditAlias((item.aliases ?? []).join('\n'));
                            setEditTrans(item.translation ?? '');
                            setEditFollow(item.followUp ?? '');
                          }}
                          title="Edit"
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => store.deleteQA(item.id)}
                          title="Delete"
                          className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {editing ? (
                    <div className="mt-3 space-y-2.5">
                      <input
                        value={editQ}
                        onChange={(e) => setEditQ(e.target.value)}
                        dir={hasArabic(editQ) ? 'rtl' : 'ltr'}
                        className={inputCls}
                      />
                      <textarea
                        value={editA}
                        onChange={(e) => setEditA(e.target.value)}
                        dir={hasArabic(editA) ? 'rtl' : 'ltr'}
                        rows={3}
                        className={inputCls}
                      />
                      <textarea
                        value={editAlias}
                        onChange={(e) => setEditAlias(e.target.value)}
                        dir="auto"
                        rows={2}
                        placeholder="Other ways clients ask this (one per line)"
                        className={inputCls}
                      />
                      <textarea
                        value={editTrans}
                        onChange={(e) => setEditTrans(e.target.value)}
                        dir="auto"
                        rows={2}
                        placeholder={`Same answer in ${item.lang === 'EN' ? 'Arabic' : 'English'} (optional)`}
                        className={inputCls}
                      />
                      <input
                        value={editFollow}
                        onChange={(e) => setEditFollow(e.target.value)}
                        dir="auto"
                        placeholder="Follow-up question (optional)"
                        className={inputCls}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditId(null)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600"
                        >
                          <X className="h-3.5 w-3.5" /> Cancel
                        </button>
                        <button
                          onClick={() => {
                            const aliases = splitLines(editAlias);
                            store.updateQA(item.id, {
                              question: editQ.trim(),
                              answer: editA.trim(),
                              aliases: aliases.length ? aliases : undefined,
                              translation: editTrans.trim() || undefined,
                              followUp: editFollow.trim() || undefined,
                            });
                            setEditId(null);
                          }}
                          className="btn-primary inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold"
                        >
                          <Check className="h-3.5 w-3.5" /> Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div
                        dir={hasArabic(item.question) ? 'rtl' : 'ltr'}
                        className="mt-2.5 text-sm font-bold text-slate-900"
                      >
                        {item.question}
                      </div>
                      <div
                        dir={hasArabic(item.answer) ? 'rtl' : 'ltr'}
                        className="mt-1 text-sm leading-relaxed text-slate-600"
                      >
                        {item.answer}
                      </div>
                      {(item.aliases?.length ?? 0) > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {item.aliases?.map((al) => (
                            <span
                              key={al}
                              dir="auto"
                              className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                            >
                              {al}
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT: Documents, tone, rules */}
      <div className="space-y-6 xl:col-span-5">
        <DocsCard store={store} />
        <LanguageCard store={store} />
        <GlossaryCard store={store} />
        <ExamplesCard store={store} />
        <ToneCard store={store} />
        <RulesCard store={store} />
      </div>
    </div>
    </div>
  );
};

const CardHeader: React.FC<{ icon: React.ReactNode; title: string; sub: string }> = ({
  icon,
  title,
  sub,
}) => (
  <div className="flex items-center gap-2.5">
    <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
      {icon}
    </div>
    <div>
      <h2 className="text-base font-black text-slate-900">{title}</h2>
      <p className="text-xs text-slate-500">{sub}</p>
    </div>
  </div>
);

const DocsCard: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const { data } = store;
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [lang, setLang] = useState<Lang>('EN');
  const [busy, setBusy] = useState<string | null>(null);
  const [notes, setNotes] = useState<{ ok: boolean; text: string }[]>([]);
  const [pendingQa, setPendingQa] = useState<Extract<FileImport, { kind: 'qa' }> | null>(null);
  const [dragging, setDragging] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const note = (ok: boolean, t: string) => setNotes((n) => [{ ok, text: t }, ...n].slice(0, 4));

  const handleFiles = async (files: FileList | File[] | null | undefined) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    for (const file of list) {
      setBusy(file.name);
      try {
        const res = await importFile(file);
        if (res.kind === 'qa') {
          if (list.length === 1) {
            setPendingQa(res);
          } else {
            store.addQAs(res.rows);
            note(true, `${file.name}: imported ${res.rows.length} questions and answers.`);
          }
        } else {
          store.addDoc({ title: res.title, text: res.text, lang: res.lang, source: res.source });
          note(
            true,
            `${file.name}: added as a document (${res.text.length.toLocaleString()} characters).` +
              (res.truncated ? ' It was very long, so only the first part was kept.' : '')
          );
        }
      } catch (e) {
        note(false, `${file.name}: ${(e as Error).message}`);
      }
    }
    setBusy(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="soft-card p-6">
      <CardHeader
        icon={<FileText className="h-4.5 w-4.5" />}
        title="Documents"
        sub="Upload PDF, Word, Excel, CSV or text files, or paste text. The AI quotes from it."
      />

      <div className="mt-4 space-y-3">
        {/* Drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-2xl border-2 border-dashed p-5 text-center transition ${
            dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50/60'
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            data-testid="doc-file-input"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          {busy ? (
            <div className="flex items-center justify-center gap-2 text-sm font-semibold text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin" /> Reading {busy}...
            </div>
          ) : (
            <>
              <Upload className="mx-auto h-6 w-6 text-indigo-600" />
              <p className="mt-2 text-sm font-bold text-slate-900">Drop files here</p>
              <p className="mt-0.5 text-xs text-slate-500">
                PDF, Word (.docx), Excel (.xlsx), CSV, TXT. Up to 15 MB each.
              </p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300"
              >
                <Upload className="h-3.5 w-3.5" /> Choose files
              </button>
            </>
          )}
        </div>

        {pendingQa && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-xs text-indigo-900">
            <p className="text-sm font-black">
              {pendingQa.title}: found {pendingQa.rows.length} questions and answers
            </p>
            <p className="mt-1">
              This file has Question and Answer columns. Import them as taught Q&amp;As, or keep the
              file as a plain document.
            </p>
            <ul className="mt-2 space-y-0.5 text-slate-700">
              {pendingQa.rows.slice(0, 3).map((r, i) => (
                <li key={i} dir="auto" className="truncate">
                  • {r.question}
                </li>
              ))}
              {pendingQa.rows.length > 3 && <li>and {pendingQa.rows.length - 3} more...</li>}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  store.addQAs(pendingQa.rows);
                  note(true, `${pendingQa.title}: imported ${pendingQa.rows.length} questions and answers.`);
                  setPendingQa(null);
                }}
                className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" /> Import {pendingQa.rows.length} Q&amp;As
              </button>
              <button
                type="button"
                onClick={() => {
                  store.addDoc({
                    title: pendingQa.title,
                    text: pendingQa.fallbackText,
                    lang: pendingQa.lang,
                    source: pendingQa.source,
                  });
                  note(true, `${pendingQa.title}: added as a document.`);
                  setPendingQa(null);
                }}
                className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300"
              >
                Add as a document instead
              </button>
              <button
                type="button"
                onClick={() => setPendingQa(null)}
                className="cursor-pointer rounded-xl px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {notes.length > 0 && (
          <ul className="space-y-1.5">
            {notes.map((n, i) => (
              <li
                key={i}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                  n.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
                role={n.ok ? 'status' : 'alert'}
              >
                {n.text}
              </li>
            ))}
          </ul>
        )}

        {/* Paste */}
        <div className="border-t border-slate-200 pt-3">
          <p className="mb-2 text-xs font-bold text-slate-700">Or paste text</p>
          <div className="space-y-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title, e.g. Fee policy"
              className={inputCls}
            />
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setLang(hasArabic(e.target.value) ? 'AR' : 'EN');
              }}
              dir={hasArabic(text) ? 'rtl' : 'ltr'}
              rows={3}
              placeholder="Paste the text here..."
              className={inputCls}
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!title.trim() || !text.trim()}
                onClick={() => {
                  store.addDoc({ title: title.trim(), text: text.trim(), lang, source: 'Pasted' });
                  setTitle('');
                  setText('');
                }}
                className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" /> Add document
              </button>
            </div>
          </div>
        </div>
      </div>

      {data.docs.length > 0 && (
        <div className="mt-4 space-y-2">
          {data.docs.map((d) => {
            const open = openId === d.id;
            return (
              <div key={d.id} className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900">{d.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {d.source ? `${d.source} · ` : ''}
                      {d.lang} · {d.text.length.toLocaleString()} characters · {d.addedAt}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => setOpenId(open ? null : d.id)}
                      aria-expanded={open}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-50"
                    >
                      Preview {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      onClick={() => store.deleteDoc(d.id)}
                      aria-label={`Delete ${d.title}`}
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {open && (
                  <div className="border-t border-slate-100 bg-slate-50 px-3.5 py-3">
                    <p className="mb-1.5 text-[11px] font-bold text-slate-500">
                      First part of the text the AI will read. Check that it looks right
                      {d.lang === 'AR' ? ' (Arabic PDFs sometimes come out in the wrong word order).' : '.'}
                    </p>
                    <div
                      dir="auto"
                      className="max-h-48 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-slate-700"
                    >
                      {d.text.slice(0, 1200)}
                      {d.text.length > 1200 ? '...' : ''}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/** Keeps a staff photo small enough to save with the training data. */
async function shrinkPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose a photo: JPG, PNG or WebP.');
  if (file.size > 8 * 1024 * 1024) throw new Error('That photo is larger than 8 MB.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 320 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser could not read that photo.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const photo = canvas.toDataURL('image/jpeg', 0.78);
  if (photo.length > 140_000) throw new Error('That photo is still too large. Try a simpler picture.');
  return photo;
}

const WhatsAppRoutingCard: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const routes = store.data.whatsappRoutes ?? [];
  const [staffPhone, setStaffPhone] = useState('');
  const [caseTypes, setCaseTypes] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [staffContact, setStaffContact] = useState('');
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(routes[0]?.id ?? null);
  const [uploadError, setUploadError] = useState('');

  return (
    <div className="soft-card p-6">
      <CardHeader
        icon={<MessageCircle className="h-4.5 w-4.5" />}
        title="Your lawyers and staff"
        sub="Add each person once. When a client describes a case, the AI suggests the person whose cases and details fit best, and messages them on WhatsApp."
      />

      <div className="mt-4 space-y-3">
        {routes.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-4 text-sm text-slate-500">
            No staff added yet. Chats are handled by your team.
          </p>
        )}
        {routes.map((r, index) => {
          const open = openId === r.id;
          const cases = r.caseTypes.split(/[,،|]+/).map((s) => s.trim()).filter(Boolean);
          return (
            <div
              key={r.id}
              className={`rounded-2xl border ${r.enabled ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-70'}`}
            >
              <div className="flex items-center gap-3 px-4 py-3">
                <label className="flex cursor-pointer items-center" title={r.enabled ? 'Active' : 'Switched off'}>
                  <input
                    type="checkbox"
                    checked={r.enabled}
                    onChange={() => store.toggleWhatsappRoute(r.id)}
                    className="h-4 w-4 accent-indigo-600"
                  />
                </label>
                {r.photo ? (
                  <img src={r.photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">
                    {(r.staffName || '?').slice(0, 1)}
                  </span>
                )}
                <button type="button" onClick={() => setOpenId(open ? null : r.id)} className="min-w-0 flex-1 cursor-pointer text-left">
                  <div className="truncate text-sm font-bold text-slate-900">{r.staffName || 'Unnamed'}</div>
                  <div className="truncate text-xs text-slate-500">
                    {r.staffRole || 'No designation yet'}
                    {index === routes.length - 1 ? ' · takes chats that match nobody else' : ''}
                  </div>
                </button>
                <span
                  className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline ${
                    r.staffPhone?.trim() ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {r.staffPhone?.trim() ? r.staffPhone.trim() : 'No WhatsApp number'}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : r.id)}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                >
                  {open ? 'Close' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => store.deleteWhatsappRoute(r.id)}
                  className="cursor-pointer rounded-lg p-1 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {open && (
                <div className="space-y-3 border-t border-slate-100 px-4 py-4">
                  <div className="flex items-center gap-3">
                    {r.photo ? (
                      <img src={r.photo} alt="" className="h-16 w-16 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-16 w-16 place-items-center rounded-full bg-slate-100 text-lg font-bold text-slate-400">
                        {(r.staffName || '?').slice(0, 1)}
                      </span>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300">
                        <Upload className="h-3.5 w-3.5" /> {r.photo ? 'Change photo' : 'Add photo'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const picked = e.target.files?.[0];
                            e.target.value = '';
                            if (!picked) return;
                            void shrinkPhoto(picked)
                              .then((photo) => store.updateWhatsappRoute(r.id, { photo }))
                              .catch((err: Error) => setUploadError(err.message));
                          }}
                        />
                      </label>
                      {r.photo && (
                        <button
                          type="button"
                          onClick={() => store.updateWhatsappRoute(r.id, { photo: undefined })}
                          className="cursor-pointer rounded-xl px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100"
                        >
                          Remove photo
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-slate-600">
                      Name
                      <input
                        value={r.staffName}
                        onChange={(e) =>
                          store.updateWhatsappRoute(r.id, {
                            staffName: e.target.value,
                            label: `${e.target.value}${r.staffRole ? ` · ${r.staffRole}` : ''}`,
                          })
                        }
                        className={`${inputCls} mt-1`}
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-600">
                      Designation
                      <input
                        value={r.staffRole}
                        onChange={(e) =>
                          store.updateWhatsappRoute(r.id, {
                            staffRole: e.target.value,
                            label: `${r.staffName}${e.target.value ? ` · ${e.target.value}` : ''}`,
                          })
                        }
                        placeholder="e.g. Senior Litigation Counsel"
                        className={`${inputCls} mt-1`}
                      />
                    </label>
                  </div>
                  <label className="block text-xs font-semibold text-slate-600">
                    Their WhatsApp number
                    <input
                      value={r.staffPhone ?? ''}
                      onChange={(e) => store.updateWhatsappRoute(r.id, { staffPhone: e.target.value })}
                      placeholder="+971 50 000 0000"
                      className={`${inputCls} mt-1`}
                    />
                    <span className="mt-1 block font-normal text-slate-500">
                      Alerts and Zoom call requests go to this number. Leave it empty and only the dashboard will show their chats.
                    </span>
                  </label>
                  <label className="block text-xs font-semibold text-slate-600">
                    Cases they handle
                    <input
                      value={r.caseTypes}
                      onChange={(e) => store.updateWhatsappRoute(r.id, { caseTypes: e.target.value })}
                      placeholder="landlord, rent, eviction, court, إيجار"
                      className={`${inputCls} mt-1`}
                    />
                    {cases.length > 0 && (
                      <span className="mt-1.5 flex flex-wrap gap-1">
                        {cases.slice(0, 12).map((c) => (
                          <span key={c} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {c}
                          </span>
                        ))}
                      </span>
                    )}
                  </label>
                  <label className="block text-xs font-semibold text-slate-600">
                    About them
                    <textarea
                      value={r.profile ?? ''}
                      onChange={(e) => store.updateWhatsappRoute(r.id, { profile: e.target.value.slice(0, 8000) })}
                      rows={3}
                      placeholder="Experience, courts, languages, and the kinds of cases they are good at."
                      className={`${inputCls} mt-1`}
                    />
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300">
                      <Upload className="h-3.5 w-3.5" /> Upload CV or details
                      <input
                        type="file"
                        accept={ACCEPT}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setUploadError('');
                          void importFile(file)
                            .then((res) => {
                              const text = res.kind === 'document' ? res.text : res.rows.map((q) => `${q.question}\n${q.answer}`).join('\n\n');
                              const files = [...(r.profileFiles ?? []), { name: file.name, text: text.slice(0, 8000) }].slice(-5);
                              store.updateWhatsappRoute(r.id, { profileFiles: files });
                            })
                            .catch((err: Error) => setUploadError(`${file.name}: ${err.message}`));
                        }}
                      />
                    </label>
                    <span className="text-[11px] text-slate-500">PDF, Word, Excel or text. The AI reads it.</span>
                    {(r.profileFiles ?? []).map((f) => (
                      <span key={f.name} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
                        {f.name}
                        <button
                          type="button"
                          className="cursor-pointer text-slate-400 hover:text-rose-600"
                          onClick={() =>
                            store.updateWhatsappRoute(r.id, { profileFiles: (r.profileFiles ?? []).filter((x) => x.name !== f.name) })
                          }
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  {uploadError && <p className="text-xs font-semibold text-rose-600">{uploadError}</p>}
                  <details className="rounded-xl bg-slate-50 px-3 py-2">
                    <summary className="cursor-pointer text-xs font-semibold text-slate-600">More settings</summary>
                    <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold text-slate-600">
                        Their Google Calendar
                        <input
                          value={r.calendarId ?? ''}
                          onChange={(e) => store.updateWhatsappRoute(r.id, { calendarId: e.target.value.trim() })}
                          placeholder="name@almahy.ae"
                          className={`${inputCls} mt-1`}
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-600">
                        Email
                        <input
                          value={r.staffContact}
                          onChange={(e) => store.updateWhatsappRoute(r.id, { staffContact: e.target.value })}
                          className={`${inputCls} mt-1`}
                        />
                      </label>
                      <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
                        Their own WhatsApp line ID (only if they have a separate WhatsApp Business number)
                        <input
                          value={r.phoneNumberId ?? ''}
                          onChange={(e) => store.updateWhatsappRoute(r.id, { phoneNumberId: e.target.value.replace(/\D/g, '') })}
                          placeholder="Leave empty when everyone uses the office WhatsApp"
                          className={`${inputCls} mt-1`}
                        />
                      </label>
                    </div>
                  </details>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!adding ? (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300"
        >
          <Plus className="h-3.5 w-3.5" /> Add staff
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!staffName.trim() || !staffRole.trim()) return;
            store.addWhatsappRoute({
              label: `${staffName.trim()}${staffRole.trim() ? ` · ${staffRole.trim()}` : ''}`,
              whatsappNumber: staffPhone.trim(),
              caseTypes: caseTypes.trim(),
              staffName: staffName.trim(),
              staffRole: staffRole.trim(),
              staffContact: staffContact.trim() || staffPhone.trim(),
              staffPhone: staffPhone.trim() || undefined,
            });
            setStaffPhone('');
            setCaseTypes('');
            setStaffName('');
            setStaffRole('');
            setStaffContact('');
            setAdding(false);
          }}
          className="mt-3 space-y-2.5 rounded-xl border border-indigo-200 bg-slate-50 p-3.5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">
              Name
              <input
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="e.g. Adv. Omar Saeed"
                className={`${inputCls} mt-1`}
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Designation
              <input
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value)}
                placeholder="e.g. Property & Rental Disputes"
                className={`${inputCls} mt-1`}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">
              Their WhatsApp number
              <input
                value={staffPhone}
                onChange={(e) => setStaffPhone(e.target.value)}
                placeholder="+971 50 000 0000"
                className={`${inputCls} mt-1`}
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Email (optional)
              <input
                value={staffContact}
                onChange={(e) => setStaffContact(e.target.value)}
                className={`${inputCls} mt-1`}
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-slate-600">
            Cases they handle
            <input
              value={caseTypes}
              onChange={(e) => setCaseTypes(e.target.value)}
              placeholder="property, rent, eviction, عقارات"
              className={`${inputCls} mt-1`}
            />
          </label>
          <p className="text-[11px] text-slate-500">
            Name and designation are required. The WhatsApp number is how they receive alerts.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold"
            >
              Add staff
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

const LanguageCard: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const s = store.data.settings;
  const [sample, setSample] = useState('');
  const check = useMemo(() => {
    if (!sample.trim()) return null;
    const style = detectStyle(sample);
    const lex = lexiconFor(store.data);
    const understood = Array.from(clientConcepts(sample, store.data))
      .filter((t) => t.startsWith('#'))
      .map((t) => conceptLabel(lex, t));
    return { style, understood };
  }, [sample, store.data]);

  return (
    <div className="soft-card p-6">
      <CardHeader
        icon={<Languages className="h-4.5 w-4.5" />}
        title="Languages and how clients write"
        sub="Clients mix languages. The AI understands them and answers the way a person would."
      />

      <ul className="mt-4 space-y-1.5">
        {COVERAGE.map((c) => (
          <li
            key={c.label}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"
          >
            <span className="flex items-center gap-1.5 font-bold text-slate-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> {c.label}
            </span>
            <span dir="auto" className="text-slate-500">
              {c.example}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 space-y-3">
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
          <input
            type="checkbox"
            checked={s.mirrorStyle}
            onChange={(e) => store.updateSettings({ mirrorStyle: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-indigo-600"
          />
          <span>
            <span className="block text-sm font-bold text-slate-900">
              Answer in the client&apos;s own style
            </span>
            <span className="block text-xs text-slate-500">
              Arabic to Arabic, English to English, simple English to Manglish or Hindi / Urdu, and
              Arabic to Arabizi. Turn off to answer only in Arabic or English.
            </span>
          </span>
        </label>

        <div>
          <label className={labelCls}>Arabic replies sound like</label>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
            {(
              [
                ['gulf', 'Everyday Gulf Arabic'],
                ['msa', 'Clear standard Arabic'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => store.updateSettings({ arabicStyle: id })}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 transition ${
                  s.arabicStyle === id ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>Check how a message is understood</label>
          <input
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            dir="auto"
            placeholder="Paste a real client message, in any language"
            className={inputCls}
          />
          {check && (
            <div className="mt-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs">
              <div className="font-black text-slate-900">{check.style.label}</div>
              <div className="mt-0.5 text-slate-600">
                Reply in {check.style.replyLang === 'AR' ? 'Arabic' : 'English'}
                {check.understood.length > 0
                  ? ` · understood: ${check.understood.join(', ')}`
                  : ' · no known keywords found (it will rely on your taught answers)'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const GlossaryCard: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const [text, setText] = useState('');
  const terms = text
    .split(/[,،\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);

  return (
    <div className="soft-card p-6">
      <CardHeader
        icon={<BookMarked className="h-4.5 w-4.5" />}
        title="Word meanings"
        sub="Words that mean the same thing, in any language. Your own words and short forms."
      />
      <p className="mt-3 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-xs leading-relaxed text-indigo-800">
        Common office words (invoice, documents, meeting, court, passport, visa and more) are already
        understood in English, Arabic, Arabizi, Manglish and Hindi / Urdu. Add the rest here, such as
        your own service names or the way your clients shorten things.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          store.addGlossary(terms);
          setText('');
        }}
        className="mt-4 flex gap-2"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          dir="auto"
          placeholder="trade licence, license, رخصة تجارية, licence renewal"
          className={inputCls}
        />
        <button
          type="submit"
          disabled={terms.length < 2}
          className="btn-primary inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-sm font-bold"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </form>
      <p className="mt-1.5 text-[11px] text-slate-500">
        Separate the words with commas. Add at least two words that mean the same thing.
      </p>

      <ul className="mt-3 space-y-2">
        {store.data.glossary.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
            Nothing added yet.
          </li>
        )}
        {store.data.glossary.map((g) => (
          <li
            key={g.id}
            className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3"
          >
            <div className="flex flex-wrap gap-1.5">
              {g.terms.map((t) => (
                <span
                  key={t}
                  dir="auto"
                  className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-800"
                >
                  {t}
                </span>
              ))}
            </div>
            <button
              onClick={() => store.deleteGlossary(g.id)}
              title="Delete"
              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

const ExamplesCard: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const [client, setClient] = useState('');
  const [reply, setReply] = useState('');

  return (
    <div className="soft-card p-6">
      <CardHeader
        icon={<MessagesSquare className="h-4.5 w-4.5" />}
        title="Example chats"
        sub="Show the AI how your team really talks. It copies the voice, length and warmth."
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          store.addExample(client, reply);
          setClient('');
          setReply('');
        }}
        className="mt-4 space-y-3"
      >
        <div>
          <label className={labelCls}>What the client wrote</label>
          <input
            value={client}
            onChange={(e) => setClient(e.target.value)}
            dir="auto"
            placeholder="e.g. bhai case enthayi, any update?"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>What your team would say</label>
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            dir="auto"
            rows={3}
            placeholder="Write it exactly as a good team member would send it on WhatsApp."
            className={inputCls}
          />
        </div>
        <button
          type="submit"
          disabled={!client.trim() || !reply.trim()}
          className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
        >
          <Plus className="h-4 w-4" /> Save example
        </button>
      </form>

      <ul className="mt-4 space-y-2">
        {store.data.examples.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
            No examples yet. Three or four good ones make the replies sound much more like your firm.
          </li>
        )}
        {store.data.examples.map((x) => (
          <li key={x.id} className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div dir="auto" className="font-bold text-slate-900">
                  {x.client}
                </div>
                <div dir="auto" className="mt-1 whitespace-pre-line text-slate-600">
                  {x.reply}
                </div>
              </div>
              <button
                onClick={() => store.deleteExample(x.id)}
                title="Delete"
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

const ToneCard: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const s = store.data.settings;
  const set = store.updateSettings;
  return (
    <div className="soft-card p-6">
      <CardHeader
        icon={<Sparkles className="h-4.5 w-4.5" />}
        title="Tone and standard replies"
        sub="How the AI sounds and what it says when it cannot answer."
      />
      <div className="mt-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Firm name</label>
            <input
              value={s.firmName}
              onChange={(e) => set({ firmName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Assistant name</label>
            <input
              value={s.assistantName}
              onChange={(e) => set({ assistantName: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Style</label>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
            {(['formal', 'friendly'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => set({ formality: f })}
                className={`cursor-pointer rounded-lg px-4 py-1.5 capitalize transition ${
                  s.formality === f ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Signature (English)</label>
            <input
              value={s.signatureEn}
              onChange={(e) => set({ signatureEn: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>التوقيع (عربي)</label>
            <input
              dir="rtl"
              value={s.signatureAr}
              onChange={(e) => set({ signatureAr: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
          <input
            type="checkbox"
            checked={s.discloseAi}
            onChange={(e) => set({ discloseAi: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-indigo-600"
          />
          <span>
            <span className="block text-sm font-bold text-slate-900">
              Tell clients it is an AI assistant
            </span>
            <span className="block text-xs text-slate-500">
              Added to the first message of each conversation. Recommended.
            </span>
          </span>
        </label>

        {(
          [
            ['When the AI does not know', 'fallbackEn', 'fallbackAr'],
            ['When a lawyer must take over', 'escalationEn', 'escalationAr'],
            ['When the client wants a meeting', 'schedulingEn', 'schedulingAr'],
          ] as const
        ).map(([title, en, ar]) => (
          <div key={title}>
            <label className={labelCls}>{title}</label>
            <textarea
              rows={2}
              value={s[en]}
              onChange={(e) => set({ [en]: e.target.value })}
              className={`${inputCls} mb-2`}
            />
            <textarea
              rows={2}
              dir="rtl"
              value={s[ar]}
              onChange={(e) => set({ [ar]: e.target.value })}
              className={inputCls}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const RulesCard: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const { data } = store;
  const [rule, setRule] = useState('');
  const [topic, setTopic] = useState('');

  return (
    <div className="soft-card p-6">
      <CardHeader
        icon={<ShieldAlert className="h-4.5 w-4.5" />}
        title="Rules and hand-over topics"
        sub="Hard limits. The AI stops and calls a lawyer on these."
      />

      <div className="mt-4">
        <label className={labelCls}>Hand to a lawyer when the message mentions</label>
        <div className="flex flex-wrap gap-2">
          {data.escalateTopics.map((t) => (
            <span
              key={t}
              dir="auto"
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700"
            >
              {t}
              <button
                onClick={() => store.removeTopic(t)}
                className="cursor-pointer text-rose-400 hover:text-rose-700"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.addTopic(topic);
            setTopic('');
          }}
          className="mt-3 flex gap-2"
        >
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Add a word or phrase"
            className={inputCls}
          />
          <button
            type="submit"
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:border-indigo-300"
          >
            Add
          </button>
        </form>
      </div>

      <div className="mt-5">
        <label className={labelCls}>Rules for the AI</label>
        <div className="space-y-2">
          {data.customRules.map((r) => (
            <div
              key={r.id}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3"
            >
              <input
                type="checkbox"
                checked={r.enabled}
                onChange={() => store.toggleRule(r.id)}
                className="mt-0.5 h-4 w-4 cursor-pointer accent-indigo-600"
              />
              <span
                className={`flex-1 text-sm ${
                  r.enabled ? 'text-slate-800' : 'text-slate-400 line-through'
                }`}
              >
                {r.text}
              </span>
              <button
                onClick={() => store.deleteRule(r.id)}
                className="cursor-pointer text-slate-300 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (rule.trim()) store.addRule(rule.trim());
            setRule('');
          }}
          className="mt-3 flex gap-2"
        >
          <input
            value={rule}
            onChange={(e) => setRule(e.target.value)}
            placeholder="Add a rule, e.g. Never quote fees"
            className={inputCls}
          />
          <button
            type="submit"
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:border-indigo-300"
          >
            Add
          </button>
        </form>
      </div>
    </div>
  );
};

/* ================================================================== */
/* TEST                                                                */
/* ================================================================== */

interface ChatMsg {
  id: number;
  from: 'client' | 'ai';
  text: string;
  decision?: Decision;
  question?: string;
}

const KIND_META: Record<
  Decision['kind'],
  { label: string; tone: string; explain: string }
> = {
  qa: {
    label: 'Answered from a taught Q&A',
    tone: 'bg-emerald-100 text-emerald-800',
    explain: 'The message matched a question you taught.',
  },
  document: {
    label: 'Answered from a document',
    tone: 'bg-teal-100 text-teal-800',
    explain: 'No Q&A matched, but a passage in your documents did.',
  },
  escalated: {
    label: 'Handed to a lawyer',
    tone: 'bg-rose-100 text-rose-800',
    explain: 'A hand-over topic was found, so the AI stopped.',
  },
  scheduling: {
    label: 'Meeting request',
    tone: 'bg-indigo-100 text-indigo-800',
    explain:
      'In production, Relevance AI checks the lawyer\'s Google Calendar here and books the meeting. This preview only shows the reply wording.',
  },
  unknown: {
    label: "Doesn't know, passes to lawyer",
    tone: 'bg-amber-100 text-amber-800',
    explain: 'Nothing you taught matches. Teach the answer so next time it knows.',
  },
  greeting: {
    label: 'Human-like receptionist greeting',
    tone: 'bg-emerald-100 text-emerald-800',
    explain: 'Welcomed the client naturally and explained how the assistant can help.',
  },
  ai: {
    label: 'Researched & written by AI (OpenAI / Gemini)',
    tone: 'bg-violet-100 text-violet-800',
    explain:
      'Researched your Q&As and uploaded documents, then wrote a natural, human-sounding reply.',
  },
};

const AiEngineCard: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const s = store.data.settings;
  const provider: AiProvider = s.aiProvider || 'openai';
  const activeModel = provider === 'gemini' ? s.geminiModel || 'gemini-2.5-flash' : s.aiModel || 'gpt-4o-mini';
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void getAiStatus().then((st) => {
      setStatus(st);
      if (st.configured) {
        const patch: Partial<typeof s> = { aiEnabled: true };
        if (provider === 'openai' && !st.openai && st.gemini) patch.aiProvider = 'gemini';
        if (provider === 'gemini' && !st.gemini && st.openai) patch.aiProvider = 'openai';
        store.updateSettings(patch);
      }
    });
  }, []);

  const test = async () => {
    setChecking(true);
    setResult(null);
    try {
      const r = await callAiModel(provider, activeModel, [
        { role: 'user', content: 'Reply with the single word: OK' },
      ]);
      const pName = r.provider === 'gemini' ? 'Google Gemini' : 'OpenAI';
      setResult({
        ok: true,
        text: `Connected to ${pName} (${r.model}): "${r.reply.trim().slice(0, 40)}"`,
      });
      const fresh = await getAiStatus();
      setStatus(fresh);
      store.updateSettings({ aiEnabled: true });
    } catch (e) {
      setResult({ ok: false, text: (e as Error).message });
    } finally {
      setChecking(false);
    }
  };

  const configured = status?.configured === true;

  return (
    <div className="soft-card p-6">
      <CardHeader
        icon={<Plug className="h-4.5 w-4.5" />}
        title="OpenAI & Gemini connection"
        sub="Researches your training pack and replies like a human assistant."
      />

      <div className="mt-4 space-y-4">
        {/* Status pills for both providers */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {status === null ? (
            <span className="inline-flex items-center gap-2 text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking server keys...
            </span>
          ) : (
            <>
              <span
                className={`rounded-full px-2.5 py-1 font-bold ${
                  status.openai ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                OpenAI: {status.openai ? 'Key ready' : 'No key'}
              </span>
              <span
                className={`rounded-full px-2.5 py-1 font-bold ${
                  status.gemini ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                Google Gemini: {status.gemini ? 'Key ready' : 'No key'}
              </span>
            </>
          )}
        </div>

        {/* Provider selector */}
        <div>
          <label className={labelCls}>AI Provider</label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'openai' as AiProvider, label: 'OpenAI (GPT-4o)', ready: status?.openai },
                { id: 'gemini' as AiProvider, label: 'Google Gemini', ready: status?.gemini },
              ]
            ).map((p) => {
              const active = provider === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    store.updateSettings({ aiProvider: p.id, aiEnabled: true });
                    setResult(null);
                  }}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <span>{p.label}</span>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      p.ready ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {status && (!status.openai || !status.gemini) && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            {status.problem ? (
              <p className="mb-2 font-semibold text-rose-700">{status.problem}</p>
            ) : null}
            <p className="font-bold text-slate-900">Add keys in <code className="rounded bg-white px-1 py-0.5">.env.local</code>:</p>
            <div className="mt-1.5 space-y-1 font-mono text-[11px] text-slate-800">
              <div>OPENAI_API_KEY=sk-...</div>
              <div>GEMINI_API_KEY=AIza...</div>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              No restart needed — save <code className="rounded bg-white px-1 py-0.5">.env.local</code> and click "Test connection".
            </p>
          </div>
        )}

        <label className="flex items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={s.aiEnabled}
            disabled={!configured}
            onChange={(e) => store.updateSettings({ aiEnabled: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-indigo-600"
          />
          <span>
            <span className="font-bold text-slate-900">
              Use {provider === 'gemini' ? 'Google Gemini' : 'OpenAI'} to research &amp; reply like a human
            </span>
            <span className="block text-xs text-slate-500">
              Searches your Q&amp;As and uploaded PDF/Word/Excel documents and replies immediately in natural conversation.
            </span>
          </span>
        </label>

        <div>
          <label className={labelCls}>
            {provider === 'gemini' ? 'Gemini Model' : 'OpenAI Model'}
          </label>
          {provider === 'gemini' ? (
            <input
              value={s.geminiModel || 'gemini-2.5-flash'}
              onChange={(e) => store.updateSettings({ geminiModel: e.target.value.trim() })}
              placeholder="gemini-2.5-flash"
              className={inputCls}
            />
          ) : (
            <input
              value={s.aiModel || 'gpt-4o-mini'}
              onChange={(e) => store.updateSettings({ aiModel: e.target.value.trim() })}
              placeholder="gpt-4o-mini"
              className={inputCls}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={test}
            disabled={checking || !activeModel}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 disabled:opacity-50"
          >
            {checking && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Test connection
          </button>
          {result && (
            <span className={`text-xs font-semibold ${result.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
              {result.text}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

const TestTab: React.FC<{
  store: TrainingStore;
  onTeach: (p: Prefill) => void;
}> = ({ store, onTeach }) => {
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [selected, setSelected] = useState<ChatMsg | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(1);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [msgs, typing]);

  const suggestions = useMemo(() => {
    const real = store.data.qas.slice(0, 1).map((q) => q.question);
    return [
      ...real,
      'wht documnts do i ned for first consltation?',
      'ابغى اعرف الـ documents المطلوبة للـ consultation',
      'invoice engane pay cheyyum?',
      'kif adfa3 el fatora?',
      'appointment venam next week',
      'Should I sue my landlord?',
    ].slice(0, 7);
  }, [store.data.qas]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || typing) return;
    const isFirst = msgs.length === 0;
    const history: ChatTurn[] = msgs.map((m) => ({
      role: m.from === 'client' ? 'user' : 'assistant',
      content: m.decision?.body ?? m.text,
    }));
    setMsgs((m) => [...m, { id: idRef.current++, from: 'client', text: t }]);
    setInput('');
    setTyping(true);

    const run = async () => {
      const local = askAssistant(t, store.data, isFirst);
      let decision = local;

      // Hard safety rules (lawyer hand-over topics) stay instant.
      // When AI is enabled, it researches all Q&As + uploaded documents and replies in natural human conversation.
      const needsAi =
        store.data.settings.aiEnabled &&
        local.kind !== 'escalated' &&
        (local.kind !== 'greeting' || !isFirst);

      if (needsAi) {
        try {
          const aiDecision = await askAssistantAi(t, history, store.data, isFirst, local);
          decision = local.kind === 'greeting' && aiDecision.kind !== 'ai' ? local : aiDecision;
        } catch (e) {
          decision = {
            ...local,
            reason: `AI provider could not be used: ${(e as Error).message} Showing local match instead.`,
          };
        }
      }

      const aiMsg: ChatMsg = {
        id: idRef.current++,
        from: 'ai',
        text: decision.reply,
        decision,
        question: t,
      };
      setMsgs((m) => [...m, aiMsg]);
      setSelected(aiMsg);
      setTyping(false);
      store.incTest();
    };
    void run();
  };

  const d = selected?.decision;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="soft-card flex h-[640px] flex-col overflow-hidden xl:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="brand-mark !h-9 !w-9 !rounded-xl !text-sm">A</div>
            <div>
              <div className="text-sm font-black text-slate-900">
                {store.data.settings.assistantName}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Test chat · pretend you
                are a client
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setMsgs([]);
              setSelected(null);
            }}
            className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-indigo-300"
          >
            New chat
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5">
          {msgs.length === 0 && (
            <div className="mx-auto mt-6 max-w-sm text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-100 text-indigo-700">
                <MessageCircle className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-base font-black text-slate-900">Try it like a client</h3>
              <p className="mt-1 text-sm text-slate-500">
                Type a message the way your clients do: English, Arabic, a mix of both, Arabizi,
                Manglish or Hindi / Urdu. Or tap a suggestion below.
              </p>
            </div>
          )}
          {msgs.map((m) => (
            <div
              key={m.id}
              className={`pop-in flex ${m.from === 'client' ? 'justify-end' : 'justify-start'}`}
            >
              <button
                type="button"
                onClick={() => m.decision && setSelected(m)}
                dir={hasArabic(m.text) ? 'rtl' : 'ltr'}
                className={`max-w-[82%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed ${
                  m.from === 'client'
                    ? 'cursor-default bg-gradient-to-br from-indigo-600 to-blue-600 text-white'
                    : `cursor-pointer border bg-white text-slate-800 shadow-xs ${
                        selected?.id === m.id ? 'border-indigo-400' : 'border-slate-200'
                      }`
                }`}
              >
                {m.text}
              </button>
            </div>
          ))}
          {typing && (
            <div className="flex justify-start">
              <div className="flex gap-1 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400"
                    style={{ animationDelay: `${i * 0.18}s` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-slate-200 bg-white p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                dir="auto"
                className="max-w-full cursor-pointer truncate rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
              >
                {s}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              dir="auto"
              placeholder="Type a client message..."
              className={inputCls}
            />
            <button
              type="submit"
              disabled={!input.trim() || typing}
              className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-bold"
            >
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </div>
      </div>

      {/* Decision panel */}
      <div className="space-y-4 xl:col-span-5">
        <div className="soft-card p-6">
          <h2 className="text-base font-black text-slate-900">Why did it reply like that?</h2>
          {!d ? (
            <p className="mt-3 text-sm text-slate-500">
              Send a message and click any AI reply to see which part of your training it used.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-black ${KIND_META[d.kind].tone}`}
              >
                {KIND_META[d.kind].label}
              </span>
              <p className="text-sm leading-relaxed text-slate-600">{KIND_META[d.kind].explain}</p>

              {d.kind !== 'ai' && (
              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-slate-600">
                  <span>Confidence</span>
                  <span>{Math.round(d.confidence * 100)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      d.confidence >= 0.7
                        ? 'bg-emerald-500'
                        : d.confidence >= 0.5
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                    }`}
                    style={{ width: `${Math.round(d.confidence * 100)}%` }}
                  />
                </div>
              </div>
              )}

              {d.inputStyle && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
                  <div className="font-bold text-amber-800">How the client wrote</div>
                  <div className="mt-0.5 font-black text-slate-900">{d.inputStyle.label}</div>
                  <div className="mt-0.5 text-slate-600">
                    Replying in {d.inputStyle.replyLang === 'AR' ? 'Arabic' : 'English'}
                    {d.inputStyle.understood.length > 0 &&
                      ` · understood: ${d.inputStyle.understood.join(', ')}`}
                  </div>
                </div>
              )}

              {d.understoodIntent && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs">
                  <div className="font-bold text-indigo-700">
                    AI Spelling &amp; Intent Check (Auto-corrected)
                  </div>
                  <div dir="auto" className="mt-0.5 font-bold text-slate-900">
                    {d.understoodIntent}
                  </div>
                </div>
              )}

              {d.routedStaff && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
                  <div className="font-bold text-emerald-800">
                    Routed ONLY to Assigned Staff (Strict Isolation)
                  </div>
                  <div className="mt-1 font-black text-slate-900">
                    {d.routedStaff.staffName}{' '}
                    <span className="font-semibold text-slate-600">
                      · {d.routedStaff.staffRole}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-emerald-800">
                    {d.routedStaff.lineLabel} ({d.routedStaff.whatsappNumber})
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {d.routedStaff.staffContact}
                  </div>
                </div>
              )}

              {d.sourceLabel && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <div className="font-bold text-slate-500">Used</div>
                  <div dir="auto" className="mt-0.5 font-bold text-slate-900">
                    {d.sourceLabel}
                  </div>
                </div>
              )}
              {d.reason && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <div className="font-bold text-slate-500">Reason</div>
                  <div className="mt-0.5 text-slate-800">{d.reason}</div>
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                {d.kind === 'unknown' && (
                  <button
                    onClick={() =>
                      onTeach({ question: selected!.question ?? '', answer: '', lang: d.lang })
                    }
                    className="btn-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
                  >
                    <Lightbulb className="h-4 w-4" /> Teach the right answer
                  </button>
                )}
                {(d.kind === 'qa' || d.kind === 'document' || d.kind === 'ai') && (
                  <button
                    onClick={() =>
                      onTeach({
                        question: selected!.question ?? '',
                        answer: d.matchedAnswer ?? d.body ?? '',
                        lang: d.lang,
                      })
                    }
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-indigo-300"
                  >
                    <Pencil className="h-4 w-4" /> This answer is wrong. Improve it
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <AiEngineCard store={store} />

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 text-xs leading-relaxed text-indigo-900">
          <b>About this preview.</b> It only uses what you taught here (Q&amp;A, documents, rules,
          tone). With OpenAI off it is a simple word-matching check. With OpenAI on, the wording is
          much more natural. Either way it is not Relevance AI itself, and it uses the same training
          pack when you send it in step 4.
        </div>
      </div>
    </div>
  );
};

/* ================================================================== */
/* REVIEW                                                              */
/* ================================================================== */

const ReviewTab: React.FC<{
  store: TrainingStore;
  onTeach: (p: Prefill) => void;
}> = ({ store, onTeach }) => {
  const list = store.data.corrections;
  const pending = list.filter((c) => c.status === 'new');
  const done = list.filter((c) => c.status !== 'new');

  return (
    <div className="space-y-6">
      <div className="soft-card p-6">
        <h2 className="text-lg font-black text-slate-900">Corrections from your lawyers</h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          When a lawyer edits an AI draft in <b>Approvals</b> before sending it, the edit lands here.
          Turn good edits into taught answers so the AI stops making the same mistake.
        </p>
      </div>

      {pending.length === 0 && (
        <div className="soft-card p-10 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-black text-slate-900">Nothing waiting for review</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Open <b>Approvals</b>, change the wording of a draft, and approve it. Your edit will
            appear here.
          </p>
        </div>
      )}

      {pending.map((c) => (
        <div key={c.id} className="soft-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-500">{c.createdAt}</div>
              <div className="mt-0.5 text-sm font-bold text-slate-900">{c.context}</div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-600">
              {c.lang}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4">
              <div className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-rose-700">
                AI wrote
              </div>
              <div
                dir={c.lang === 'AR' ? 'rtl' : 'ltr'}
                className="whitespace-pre-line text-sm leading-relaxed text-slate-700"
              >
                {c.aiDraft}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-700">
                Lawyer sent
              </div>
              <div
                dir={c.lang === 'AR' ? 'rtl' : 'ltr'}
                className="whitespace-pre-line text-sm leading-relaxed text-slate-800"
              >
                {c.humanFinal}
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={() => store.resolveCorrection(c.id, 'dismissed')}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:border-slate-300"
            >
              Dismiss
            </button>
            <button
              onClick={() =>
                onTeach({
                  question: c.context,
                  answer: c.humanFinal,
                  lang: c.lang,
                  fromCorrectionId: c.id,
                })
              }
              className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <Lightbulb className="h-3.5 w-3.5" /> Teach this answer
            </button>
          </div>
        </div>
      ))}

      {done.length > 0 && (
        <div className="soft-card p-6">
          <h3 className="text-sm font-black text-slate-900">Already handled ({done.length})</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {done.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <span className="truncate text-slate-700">{c.context}</span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 font-bold ${
                    c.status === 'learned'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {c.status === 'learned' ? 'Taught' : 'Dismissed'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ================================================================== */
/* EXPORT                                                              */
/* ================================================================== */

const ExportTab: React.FC<{ store: TrainingStore }> = ({ store }) => {
  const { data } = store;
  const s = data.settings;
  const prompt = useMemo(() => buildSystemPrompt(data), [data]);
  const csv = useMemo(() => buildQaCsv(data), [data]);
  const realCount = data.qas.filter((q) => !q.sample).length;
  const [copied, setCopied] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const [relKey, setRelKey] = useState('');
  const [agents, setAgents] = useState<RelevanceAgentSummary[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    ok: boolean;
    text: string;
    agentUrl?: string;
    workforceUrl?: string;
  } | null>(null);

  const region = s.relevanceRegion || 'd7b62b';
  const projectId = s.relevanceProjectId || 'ce1ca625-1d96-58be-8d61-584399d3a845';
  const workforceUrl = `https://app.relevanceai.com/workspace/${region}/${projectId}?tab=workforces`;

  const fetchAgents = async () => {
    setLoadingAgents(true);
    setSyncResult(null);
    try {
      const res = await listRelevanceAgents({
        apiKey: relKey || undefined,
        region,
        projectId,
      });
      setAgents(res.agents);
      if (res.agents.length > 0 && !s.relevanceAgentId) {
        store.updateSettings({ relevanceAgentId: res.agents[0].id });
      }
      setSyncResult({
        ok: true,
        text: `Loaded ${res.agents.length} agent(s) from your Relevance AI workspace.`,
      });
    } catch (e) {
      setSyncResult({ ok: false, text: (e as Error).message });
    } finally {
      setLoadingAgents(false);
    }
  };

  const pushToRelevance = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await syncRelevanceAgent({
        apiKey: relKey || undefined,
        region,
        projectId,
        agentId: s.relevanceAgentId || undefined,
        name: s.assistantName || 'Almahy Legal Client Assistant',
        systemPrompt: prompt,
      });
      if (res.agentId) {
        store.updateSettings({ relevanceAgentId: res.agentId });
      }
      store.markExported();
      setSyncResult({
        ok: true,
        text: `Synced training to Relevance AI Agent (${res.agentId}).`,
        agentUrl: res.agentUrl,
        workforceUrl: res.workforceUrl,
      });
    } catch (e) {
      setSyncResult({ ok: false, text: (e as Error).message });
    } finally {
      setSyncing(false);
    }
  };

  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    store.markExported();
    setTimeout(() => setCopied(null), 1500);
  };

  const onImport = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as TrainingData;
        if (!Array.isArray(parsed.qas) || !parsed.settings) throw new Error('bad shape');
        store.importAll(parsed);
        setImportMsg('Training pack restored.');
      } catch {
        setImportMsg('That file is not a valid training pack.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Direct Relevance AI Workspace Sync Card */}
      <div className="soft-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-indigo-700">
              Connected Workspace
            </span>
            <h2 className="mt-2 text-lg font-black text-slate-900">
              Sync directly with your Relevance AI Workspace
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-600">
              Push your trained system prompt, Q&amp;As, and uploaded document excerpts straight to
              your Relevance AI project (<code className="font-mono text-xs">{region} / {projectId}</code>),
              or copy/download them manually below.
            </p>
          </div>
          <a
            href={workforceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
          >
            Open Relevance AI Workforces ↗
          </a>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className={labelCls}>Region</label>
            <input
              value={region}
              onChange={(e) => store.updateSettings({ relevanceRegion: e.target.value.trim() })}
              placeholder="d7b62b"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Project ID</label>
            <input
              value={projectId}
              onChange={(e) => store.updateSettings({ relevanceProjectId: e.target.value.trim() })}
              placeholder="ce1ca625-1d96-58be-8d61-584399d3a845"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>
              Relevance AI API Key (or set <code className="font-mono">RELEVANCE_API_KEY</code> in .env.local)
            </label>
            <input
              type="password"
              value={relKey}
              onChange={(e) => setRelKey(e.target.value)}
              placeholder="sk-... or project_id:sk-..."
              className={inputCls}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Target Agent ID (leave blank to create a new Almahy Agent)</label>
            <div className="flex gap-2">
              {agents.length > 0 ? (
                <select
                  value={s.relevanceAgentId}
                  onChange={(e) => store.updateSettings({ relevanceAgentId: e.target.value })}
                  className={inputCls}
                >
                  <option value="">+ Create new agent</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.id.slice(0, 8)}...)
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={s.relevanceAgentId}
                  onChange={(e) => store.updateSettings({ relevanceAgentId: e.target.value.trim() })}
                  placeholder="Optional: paste existing agent_id or click Load Agents"
                  className={inputCls}
                />
              )}
              <button
                type="button"
                onClick={fetchAgents}
                disabled={loadingAgents}
                className="shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 disabled:opacity-50"
              >
                {loadingAgents ? 'Loading...' : 'Load Agents'}
              </button>
            </div>
          </div>

          <div className="flex items-end gap-3">
            <button
              type="button"
              onClick={pushToRelevance}
              disabled={syncing}
              className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-50"
            >
              {syncing && <Loader2 className="h-4 w-4 animate-spin" />}
              Push Training to Relevance AI Agent
            </button>
          </div>
        </div>

        {syncResult && (
          <div
            className={`mt-4 rounded-xl border p-3.5 text-xs font-semibold ${
              syncResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <div>{syncResult.text}</div>
            {syncResult.agentUrl && (
              <div className="mt-2 flex flex-wrap gap-3">
                <a
                  href={syncResult.agentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-emerald-700"
                >
                  Open Agent in Relevance AI ↗
                </a>
                {syncResult.workforceUrl && (
                  <a
                    href={syncResult.workforceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline hover:text-emerald-700"
                  >
                    Open Workforces Canvas ↗
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="soft-card flex flex-col p-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-black text-slate-900">Agent instructions</h3>
            <div className="flex gap-2">
              <button
                onClick={() => copy('prompt', prompt)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#008069] px-3.5 py-2 text-xs font-bold text-white"
              >
                {copied === 'prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === 'prompt' ? 'Copied' : 'Copy'}
              </button>
              <button
                onClick={() => {
                  download('almahy-agent-instructions.txt', prompt);
                  store.markExported();
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
              >
                <Download className="h-3.5 w-3.5" /> .txt
              </button>
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Built from your tone, rules and hand-over topics. Updates as you teach.
          </p>
          <pre className="mt-4 max-h-[420px] flex-1 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-[11px] leading-relaxed text-slate-700">
            {prompt}
          </pre>
        </div>

        <div className="space-y-6">
          <div className="soft-card p-6">
            <h3 className="text-base font-black text-slate-900">Q&amp;A knowledge table</h3>
            <p className="mt-1 text-xs text-slate-500">
              {realCount} real entries (samples are left out). Columns: question, answer, language,
              category.
            </p>
            <button
              disabled={realCount === 0}
              onClick={() => {
                download('almahy-qa-knowledge.csv', csv, 'text/csv');
                store.markExported();
              }}
              className="btn-primary mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
            >
              <Download className="h-4 w-4" /> Download CSV
            </button>
            {realCount === 0 && (
              <p className="mt-2 text-xs font-semibold text-amber-700">
                Teach at least one real answer first.
              </p>
            )}
          </div>

          <div className="soft-card p-6">
            <h3 className="text-base font-black text-slate-900">Backup and restore</h3>
            <p className="mt-1 text-xs text-slate-500">
              Save everything you taught as one file, or load a saved one on another computer.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() =>
                  download('almahy-training-pack.json', JSON.stringify(data, null, 2), 'application/json')
                }
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-indigo-300"
              >
                <Download className="h-4 w-4" /> Save training pack
              </button>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => onImport(e.target.files?.[0])}
              />
              <button
                onClick={() => importRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-indigo-300"
              >
                <Upload className="h-4 w-4" /> Load pack
              </button>
              <button
                onClick={() => {
                  if (window.confirm('Delete everything you taught and start again?')) store.resetAll();
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" /> Reset
              </button>
            </div>
            {importMsg && <p className="mt-3 text-xs font-bold text-indigo-700">{importMsg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
