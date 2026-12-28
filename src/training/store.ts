import { useCallback, useEffect, useState } from 'react';
import {
  conceptLabel,
  conceptTokens,
  detectStyle,
  getLexicon,
  looksMisspelled,
  normalizeText,
  rawTokens,
  setKnownWords,
} from './language';
import type { Lexicon, StyleInfo } from './language';

export type Lang = 'EN' | 'AR';

export interface QA {
  id: string;
  question: string;
  answer: string;
  lang: Lang;
  category: string;
  sample?: boolean;
  /** Other ways clients ask the same thing: Arabic, Manglish, slang, short forms. */
  aliases?: string[];
  /** The same answer written in the other language, so each client gets their own. */
  translation?: string;
  /** Optional next question a person would ask, added after the answer. */
  followUp?: string;
  /** Saved automatically from a staff reply in the live inbox. */
  learned?: boolean;
}

/** Words that all mean the same thing, in any language, for example "POA, power of attorney, توكيل". */
export interface GlossaryEntry {
  id: string;
  terms: string[];
}

/** A real exchange that shows how the firm talks. The AI copies the style. */
export interface ChatExample {
  id: string;
  client: string;
  reply: string;
}

export interface TrainingDoc {
  id: string;
  title: string;
  lang: Lang;
  text: string;
  addedAt: string;
  /** Where it came from, e.g. PDF, Word, Excel, Text, Pasted */
  source?: string;
}

export interface CustomRule {
  id: string;
  text: string;
  enabled: boolean;
}

export interface WhatsAppRoute {
  id: string;
  label: string;
  whatsappNumber: string;
  caseTypes: string;
  staffName: string;
  staffRole: string;
  staffContact: string;
  enabled: boolean;
  /** WhatsApp Cloud API "Phone number ID" of this line. Chats arriving on it go to this staff member. */
  phoneNumberId?: string;
  /** Staff member's own WhatsApp number for automatic notifications, e.g. 971501234567. */
  staffPhone?: string;
  /** Google Calendar used to find free times and book meetings for this staff member. */
  calendarId?: string;
  /** Bio, experience and the kinds of cases they handle. The AI reads this when choosing who should take a chat. */
  profile?: string;
  /** Files uploaded for this person (CV, licence, case list). The text is what the AI studies. */
  profileFiles?: { name: string; text: string }[];
  /** Small JPEG photo, stored as a data URL so it stays with the staff record. */
  photo?: string;
}

export interface Correction {
  id: string;
  createdAt: string;
  context: string;
  aiDraft: string;
  humanFinal: string;
  lang: Lang;
  status: 'new' | 'learned' | 'dismissed';
}

export type AiProvider = 'openai' | 'gemini' | 'relevance';

export interface AssistantSettings {
  firmName: string;
  assistantName: string;
  formality: 'formal' | 'friendly';
  signatureEn: string;
  signatureAr: string;
  discloseAi: boolean;
  fallbackEn: string;
  fallbackAr: string;
  escalationEn: string;
  escalationAr: string;
  schedulingEn: string;
  schedulingAr: string;
  /** Use AI (OpenAI, Gemini, or Relevance AI) in the test chat for natural, human-like replies */
  aiEnabled: boolean;
  aiProvider: AiProvider;
  aiModel: string;
  geminiModel: string;
  relevanceRegion: string;
  relevanceProjectId: string;
  relevanceAgentId: string;
  /** Answer in the client's own style (Arabic, English, Manglish, Arabizi) instead of one fixed language. */
  mirrorStyle: boolean;
  /** Arabic replies: everyday Gulf Arabic or clear Modern Standard Arabic. */
  arabicStyle: 'gulf' | 'msa';

  /* Autopilot (the always-on server that answers WhatsApp by itself) */
  autopilotEnabled: boolean;
  /** 'all': the AI also writes answers that were not taught. 'taught': only taught answers, the rest go to staff. */
  autoReplyMode: 'all' | 'taught';
  /** Lawyer-only topics: the AI answers too (and the lawyer is told), or they go straight to the lawyer. */
  aiHandlesSensitive: boolean;
  autoBook: boolean;
  /** An AI receptionist joins each booked Zoom call (through Recall.ai) and talks with the client until the lawyer arrives. */
  zoomVoiceAgent: boolean;
  /** The lawyer accepts each Zoom call on WhatsApp before the link is sent; with no answer, the AI takes the call. */
  lawyerApproval: boolean;
  approvalWaitMin: number;
  autoLearn: boolean;
  notifyStaff: boolean;
  /** Seconds to wait before replying, so it does not feel robotic. */
  replyDelaySec: number;
  /** Working days for meetings, 0 = Sunday ... 6 = Saturday. */
  bookingDays: number[];
  bookingStart: string;
  bookingEnd: string;
  slotMinutes: number;
  bookingDaysAhead: number;
  /** Version of the reply wording. Older saved wording is refreshed when this is missing or lower. */
  humanVersion?: number;
  /** Set once the AI receptionist has been switched on for saved settings. */
  receptionistVersion?: number;
}

export interface TrainingData {
  qas: QA[];
  docs: TrainingDoc[];
  customRules: CustomRule[];
  whatsappRoutes: WhatsAppRoute[];
  glossary: GlossaryEntry[];
  examples: ChatExample[];
  escalateTopics: string[];
  settings: AssistantSettings;
  corrections: Correction[];
  testCount: number;
  exported: boolean;
}

export const CATEGORIES = [
  'Case status',
  'Documents',
  'Fees & payments',
  'Meetings',
  'General',
];

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const DEFAULT_SETTINGS: AssistantSettings = {
  firmName: 'Almahy for Legal Services',
  assistantName: 'Almahy Assistant',
  formality: 'formal',
  signatureEn: '— Almahy for Legal Services',
  signatureAr: '— مكتب الماحي للخدمات القانونية',
  discloseAi: true,
  fallbackEn:
    'Thank you for your question. I have shared it with your lawyer, who will get back to you shortly.',
  fallbackAr: 'شكراً لسؤالك. تمت مشاركته مع المحامي المختص، وسيتواصل معك قريباً.',
  escalationEn:
    "This matter needs your lawyer's personal attention. I have passed it on, and they will contact you shortly.",
  escalationAr: 'هذا الموضوع يحتاج إلى متابعة المحامي شخصياً. تم تحويله إليه وسيتواصل معك قريباً.',
  schedulingEn:
    'I would be happy to arrange a meeting with our team. Which day and time would suit you?',
  schedulingAr: 'يسعدني ترتيب اجتماع مع فريقنا. ما اليوم والوقت المناسبان لك؟',
  humanVersion: 3,
  aiEnabled: true,
  aiProvider: 'openai',
  aiModel: 'gpt-4o-mini',
  geminiModel: 'gemini-2.5-flash',
  relevanceRegion: 'd7b62b',
  relevanceProjectId: 'ce1ca625-1d96-58be-8d61-584399d3a845',
  relevanceAgentId: '',
  mirrorStyle: true,
  arabicStyle: 'gulf',
  autopilotEnabled: true,
  autoReplyMode: 'all',
  aiHandlesSensitive: true,
  autoBook: true,
  zoomVoiceAgent: true,
  receptionistVersion: 1,
  lawyerApproval: true,
  approvalWaitMin: 5,
  autoLearn: true,
  notifyStaff: true,
  replyDelaySec: 0,
  bookingDays: [0, 1, 2, 3, 4],
  bookingStart: '09:00',
  bookingEnd: '19:00',
  slotMinutes: 30,
  bookingDaysAhead: 7,
};

const SAMPLE_QAS: QA[] = [
  {
    id: 'sample-1',
    question: 'What documents should I bring to my first consultation?',
    answer:
      'Please bring a valid Emirates ID or passport, any contracts or notices related to your matter, and any court papers you have received. Your lawyer will tell you if anything else is needed.',
    lang: 'EN',
    category: 'Documents',
    sample: true,
  },
  {
    id: 'sample-2',
    question: 'ما هي المستندات المطلوبة للاستشارة الأولى؟',
    answer:
      'يرجى إحضار الهوية الإماراتية أو جواز السفر، وأي عقود أو إشعارات متعلقة بموضوعكم، وأي أوراق صادرة عن المحكمة. سيخبركم المحامي إن لزم أي مستند آخر.',
    lang: 'AR',
    category: 'Documents',
    sample: true,
  },
  {
    id: 'sample-3',
    question: 'How can I pay my invoice?',
    answer:
      'The payment details are on your invoice. If you need help, reply here and our finance team will assist you.',
    lang: 'EN',
    category: 'Fees & payments',
    sample: true,
    aliases: ['invoice engane pay cheyyum?', 'kif adfa3 el fatora?', 'invoice kaise pay karna hai?'],
    translation: 'تفاصيل الدفع موجودة في الفاتورة. إذا احتجت مساعدة، رد هنا وسيساعدك فريق المالية.',
  },
  {
    id: 'sample-4',
    question: 'What are your office hours?',
    answer: 'Our office is open Sunday to Thursday, 9:00 am to 7:00 pm UAE time. We are closed on Friday and Saturday.',
    lang: 'EN',
    category: 'General',
    sample: true,
  },
  {
    id: 'sample-5',
    question: 'ما هي ساعات العمل؟',
    answer: 'مكتبنا مفتوح من الأحد إلى الخميس، من 9 صباحاً حتى 7 مساءً بتوقيت الإمارات. نغلق يومي الجمعة والسبت.',
    lang: 'AR',
    category: 'General',
    sample: true,
  },
];

export const DEFAULT_WHATSAPP_ROUTES: WhatsAppRoute[] = [];

/** Made-up staff that earlier versions shipped with. */
const SAMPLE_STAFF = new Set(['Adv. Tariq Al-Mansoori', 'Adv. Layla Hassan', 'Nadia K.', 'Sara Al-Suwaidi']);

/** Shown on chats when no staff member has been added. */
export const TEAM_NAME = 'Our team';

export const DEFAULT_DATA: TrainingData = {
  qas: SAMPLE_QAS,
  docs: [],
  customRules: [
    { id: 'rule-1', text: 'Never share information about other clients or other cases.', enabled: true },
    {
      id: 'rule-2',
      text: 'Only state hearing dates and case status that appear in the approved case facts.',
      enabled: true,
    },
    { id: 'rule-3', text: 'Never promise a court outcome or a decision date.', enabled: true },
  ],
  whatsappRoutes: DEFAULT_WHATSAPP_ROUTES,
  glossary: [],
  examples: [],
  escalateTopics: [
    'legal advice',
    'my chances',
    'should i sue',
    'complaint',
    'refund',
    'urgent',
    'استشارة قانونية',
    'شكوى',
    'دعوى',
    'عاجل',
  ],
  settings: DEFAULT_SETTINGS,
  corrections: [],
  testCount: 0,
  exported: false,
};

const KEY = 'almahy.training.v1';

/** Saved settings with the defaults filled in. Settings saved before the receptionist came back get it switched on. */
export function mergeSettings(saved: Partial<AssistantSettings> | undefined): AssistantSettings {
  const merged = { ...DEFAULT_SETTINGS, ...(saved ?? {}) };
  if (!saved?.receptionistVersion) merged.zoomVoiceAgent = true;
  return merged;
}

/** Keeps the firm's own settings, but refreshes the reply wording and tone to the newer, more human version. */
function upgradeSettings(saved: Partial<AssistantSettings> | undefined): AssistantSettings {
  const merged = mergeSettings(saved);
  if ((saved?.humanVersion ?? 0) >= (DEFAULT_SETTINGS.humanVersion ?? 3)) return merged;
  return {
    ...merged,
    formality: DEFAULT_SETTINGS.formality,
    fallbackEn: DEFAULT_SETTINGS.fallbackEn,
    fallbackAr: DEFAULT_SETTINGS.fallbackAr,
    escalationEn: DEFAULT_SETTINGS.escalationEn,
    escalationAr: DEFAULT_SETTINGS.escalationAr,
    schedulingEn: DEFAULT_SETTINGS.schedulingEn,
    schedulingAr: DEFAULT_SETTINGS.schedulingAr,
    humanVersion: DEFAULT_SETTINGS.humanVersion,
  };
}

/** Keep the staff WhatsApp number, the line number, and the phone inside the contact line the same. */
export function syncStaffPhone(route: WhatsAppRoute, phone = route.staffPhone ?? ''): WhatsAppRoute {
  const next = phone.trim();
  const previousNumbers = [route.staffPhone, route.whatsappNumber]
    .map((value) => (value || '').trim())
    .filter((value, index, all) => value && value !== next && all.indexOf(value) === index);
  let staffContact = route.staffContact || '';
  for (const previous of previousNumbers) {
    if (staffContact.includes(previous)) staffContact = staffContact.split(previous).join(next);
    else {
      const digits = previous.replace(/\D/g, '');
      if (digits.length >= 8) {
        staffContact = staffContact.replace(/\+?\d[\d\s-]{7,}\d/g, (part) =>
          part.replace(/\D/g, '') === digits ? next : part
        );
      }
    }
  }
  staffContact = staffContact.replace(/\s·\s*$/, '').replace(/^\s·\s*/, '').replace(/\s·\s·\s/g, ' · ').trim();
  return {
    ...route,
    staffPhone: next || undefined,
    whatsappNumber: next,
    staffContact,
  };
}

export function syncStaffNumbers(routes: WhatsAppRoute[]): WhatsAppRoute[] {
  return routes
    .filter((route) => !(/^wa-route-\d$/.test(route.id) && SAMPLE_STAFF.has(route.staffName)))
    .map((route) => (route.staffPhone?.trim() ? syncStaffPhone(route, route.staffPhone) : route));
}

function load(): TrainingData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as Partial<TrainingData>;
    const routes =
      Array.isArray(parsed.whatsappRoutes)
        ? parsed.whatsappRoutes
        : DEFAULT_WHATSAPP_ROUTES;
    return {
      ...DEFAULT_DATA,
      ...parsed,
      whatsappRoutes: syncStaffNumbers(routes),
      settings: upgradeSettings(parsed.settings),
    };
  } catch {
    return DEFAULT_DATA;
  }
}

export function useTrainingStore() {
  const [data, setData] = useState<TrainingData>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [data]);

  const addQA = useCallback((qa: Omit<QA, 'id'>) => {
    setData((d) => ({ ...d, qas: [{ ...qa, id: uid('qa') }, ...d.qas] }));
  }, []);
  const addQAs = useCallback((list: Omit<QA, 'id'>[]) => {
    setData((d) => ({
      ...d,
      qas: [...list.map((qa) => ({ ...qa, id: uid('qa') })), ...d.qas],
    }));
  }, []);
  const updateQA = useCallback((id: string, patch: Partial<QA>) => {
    setData((d) => ({
      ...d,
      qas: d.qas.map((q) => (q.id === id ? { ...q, ...patch, sample: false } : q)),
    }));
  }, []);
  const deleteQA = useCallback((id: string) => {
    setData((d) => ({ ...d, qas: d.qas.filter((q) => q.id !== id) }));
  }, []);
  const removeSamples = useCallback(() => {
    setData((d) => ({ ...d, qas: d.qas.filter((q) => !q.sample) }));
  }, []);

  const addDoc = useCallback((doc: Omit<TrainingDoc, 'id' | 'addedAt'>) => {
    setData((d) => ({
      ...d,
      docs: [{ ...doc, id: uid('doc'), addedAt: new Date().toLocaleDateString() }, ...d.docs],
    }));
  }, []);
  const deleteDoc = useCallback((id: string) => {
    setData((d) => ({ ...d, docs: d.docs.filter((x) => x.id !== id) }));
  }, []);

  const addRule = useCallback((text: string) => {
    setData((d) => ({
      ...d,
      customRules: [...d.customRules, { id: uid('rule'), text, enabled: true }],
    }));
  }, []);
  const toggleRule = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      customRules: d.customRules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
    }));
  }, []);
  const deleteRule = useCallback((id: string) => {
    setData((d) => ({ ...d, customRules: d.customRules.filter((r) => r.id !== id) }));
  }, []);

  const addWhatsappRoute = useCallback((route: Omit<WhatsAppRoute, 'id' | 'enabled'>) => {
    // The last entry takes chats that match nobody's keywords (reception), so new lawyers go above it.
    setData((d) => {
      const added = { ...route, id: uid('wa'), enabled: true };
      const list = d.whatsappRoutes;
      return {
        ...d,
        whatsappRoutes: list.length ? [...list.slice(0, -1), added, list[list.length - 1]] : [added],
      };
    });
  }, []);
  const toggleWhatsappRoute = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      whatsappRoutes: d.whatsappRoutes.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  }, []);
  const updateWhatsappRoute = useCallback((id: string, patch: Partial<WhatsAppRoute>) => {
    setData((d) => ({
      ...d,
      whatsappRoutes: d.whatsappRoutes.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if (!('staffPhone' in patch)) return next;
        const synced = syncStaffPhone(r, patch.staffPhone ?? '');
        return {
          ...next,
          staffPhone: synced.staffPhone,
          whatsappNumber: synced.whatsappNumber,
          staffContact: 'staffContact' in patch ? next.staffContact : synced.staffContact,
        };
      }),
    }));
  }, []);
  const deleteWhatsappRoute = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      whatsappRoutes: d.whatsappRoutes.filter((r) => r.id !== id),
    }));
  }, []);

  const addTopic = useCallback((topic: string) => {
    const t = topic.trim().toLowerCase();
    if (!t) return;
    setData((d) =>
      d.escalateTopics.includes(t) ? d : { ...d, escalateTopics: [...d.escalateTopics, t] }
    );
  }, []);
  const removeTopic = useCallback((topic: string) => {
    setData((d) => ({ ...d, escalateTopics: d.escalateTopics.filter((t) => t !== topic) }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AssistantSettings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  const addCorrection = useCallback((c: Omit<Correction, 'id' | 'createdAt' | 'status'>) => {
    setData((d) => ({
      ...d,
      corrections: [
        { ...c, id: uid('cor'), createdAt: new Date().toLocaleString(), status: 'new' },
        ...d.corrections,
      ],
    }));
  }, []);
  const resolveCorrection = useCallback((id: string, status: 'learned' | 'dismissed') => {
    setData((d) => ({
      ...d,
      corrections: d.corrections.map((c) => (c.id === id ? { ...c, status } : c)),
    }));
  }, []);

  const incTest = useCallback(() => {
    setData((d) => ({ ...d, testCount: d.testCount + 1 }));
  }, []);
  const markExported = useCallback(() => {
    setData((d) => ({ ...d, exported: true }));
  }, []);
  const importAll = useCallback((incoming: TrainingData) => {
    setData({
      ...DEFAULT_DATA,
      ...incoming,
      glossary: Array.isArray(incoming.glossary) ? incoming.glossary : [],
      examples: Array.isArray(incoming.examples) ? incoming.examples : [],
      whatsappRoutes: syncStaffNumbers(incoming.whatsappRoutes ?? []),
      settings: upgradeSettings(incoming.settings),
    });
  }, []);

  const addGlossary = useCallback((terms: string[]) => {
    const clean = Array.from(new Set(terms.map((t) => t.trim()).filter(Boolean)));
    if (clean.length < 2) return;
    setData((d) => ({ ...d, glossary: [...d.glossary, { id: uid('gl'), terms: clean }] }));
  }, []);
  const deleteGlossary = useCallback((id: string) => {
    setData((d) => ({ ...d, glossary: d.glossary.filter((g) => g.id !== id) }));
  }, []);
  const addExample = useCallback((client: string, reply: string) => {
    if (!client.trim() || !reply.trim()) return;
    setData((d) => ({
      ...d,
      examples: [{ id: uid('ex'), client: client.trim(), reply: reply.trim() }, ...d.examples],
    }));
  }, []);
  const deleteExample = useCallback((id: string) => {
    setData((d) => ({ ...d, examples: d.examples.filter((x) => x.id !== id) }));
  }, []);
  const resetAll = useCallback(() => setData(DEFAULT_DATA), []);

  return {
    data,
    addQA,
    addQAs,
    updateQA,
    deleteQA,
    removeSamples,
    addDoc,
    deleteDoc,
    addRule,
    toggleRule,
    deleteRule,
    addWhatsappRoute,
    toggleWhatsappRoute,
    updateWhatsappRoute,
    deleteWhatsappRoute,
    addGlossary,
    deleteGlossary,
    addExample,
    deleteExample,
    addTopic,
    removeTopic,
    updateSettings,
    addCorrection,
    resolveCorrection,
    incTest,
    markExported,
    importAll,
    resetAll,
  };
}

export type TrainingStore = ReturnType<typeof useTrainingStore>;

/* ------------------------------------------------------------------ */
/* Matching engine (runs locally, only on the data you have taught)    */
/* ------------------------------------------------------------------ */

export const normalize = normalizeText;
export const tokenize = rawTokens;

/** The firm's word list (built-in meanings plus its own glossary). */
let knownFor: { qas: QA[]; docs: TrainingDoc[]; words: Set<string> } | null = null;

export function lexiconFor(data: TrainingData): Lexicon {
  if (!knownFor || knownFor.qas !== data.qas || knownFor.docs !== data.docs) {
    const words = new Set<string>();
    const add = (text?: string) => text && rawTokens(text).forEach((w) => w.length >= 5 && words.add(w));
    // Learned replies and aliases can hold client spellings, so only the firm's own wording counts.
    for (const qa of data.qas) {
      if (qa.learned) continue;
      add(qa.question);
      add(qa.answer);
    }
    for (const doc of data.docs) add(doc.text);
    knownFor = { qas: data.qas, docs: data.docs, words };
  }
  setKnownWords(knownFor.words);
  return getLexicon(data.glossary ?? []);
}

/** A set of concepts for a client message (typos allowed). */
export function clientConcepts(message: string, data: TrainingData): Set<string> {
  return new Set(conceptTokens(message, lexiconFor(data), true));
}

const taughtCache = new Map<string, Set<string>>();

/** A set of concepts for text the firm wrote (cached, because documents can be long). */
function taughtConcepts(text: string, lex: Lexicon): Set<string> {
  const key = lex.signature + '\u0001' + text;
  const hit = taughtCache.get(key);
  if (hit) return hit;
  if (taughtCache.size > 4000) taughtCache.clear();
  const set = new Set(conceptTokens(text, lex, false));
  taughtCache.set(key, set);
  return set;
}

/** Score 0..1: how much of the client's meaning is found in a taught question. */
function overlapScore(q: Set<string>, k: Set<string>): number {
  if (q.size === 0 || k.size === 0) return 0;
  let overlap = 0;
  q.forEach((t) => {
    if (tokensMatchFuzzy(t, k)) overlap++;
  });
  return overlap / Math.sqrt(q.size * k.size);
}

/** Words too general to pick a taught answer on their own. */
const VAGUE = new Set([
  'where', 'today', 'tomorrow', 'yesterday', 'time', 'day', 'date', 'week', 'office', 'team', 'client',
  'person', 'people', 'speak', 'talk', 'chat', 'work', 'start', 'open', 'set', 'same', 'result', 'first',
  'name', 'number', 'dubai', 'uae', 'almahy', 'online', 'whatsapp', 'message',
  'reply', 'call', 'problem', 'issue', 'situation', 'test', 'testing', 'hello', 'morning', 'evening',
  '#legal', '#case', '#lawyer', '#status', '#money', '#meeting', '#court', 'مكتب', 'فريق', 'اليوم', 'وقت',
  'دبي', 'شركه', 'long', 'quickly', 'personal', 'company', 'business', 'family', 'year',
  'يوم', 'مشكله', 'safe',
]);

const plainText = (s: string) => normalizeText(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** How well a client message fits one way of asking a taught question. */
function matchScore(q: Set<string>, k: Set<string>): number {
  const score = overlapScore(q, k);
  if (!score) return 0;
  // A single word only counts when the taught phrasing is that same word.
  if (q.size === 1) {
    const only = [...q][0];
    if (VAGUE.has(only) || k.size > 1) return 0;
  }
  if ([...q].every((t) => VAGUE.has(t))) return 0;
  return score;
}

/** Every question a client might use for this entry: the question and its other phrasings. */
export function qaVariants(qa: QA): string[] {
  return [qa.question, ...(qa.aliases ?? [])].filter((s) => s.trim());
}

/** The answer in the client's language, if the firm taught both. */
export function answerFor(qa: QA, lang: Lang): string {
  const base = lang !== qa.lang && qa.translation?.trim() ? qa.translation.trim() : qa.answer;
  return qa.followUp?.trim() ? `${base}\n\n${qa.followUp.trim()}` : base;
}

export type DecisionKind = 'qa' | 'document' | 'escalated' | 'scheduling' | 'unknown' | 'ai' | 'greeting';

export interface Decision {
  kind: DecisionKind;
  reply: string;
  confidence: number;
  lang: Lang;
  sourceLabel?: string;
  sourceId?: string;
  reason?: string;
  matchedAnswer?: string;
  /** For AI replies: the message without greeting and signature */
  body?: string;
  /** The client asked about their own records and must be verified first. */
  verifyClient?: boolean;
  /** Which WhatsApp line & single staff member this chat is routed to */
  routedStaff?: {
    lineLabel: string;
    whatsappNumber: string;
    staffName: string;
    staffRole: string;
    staffContact: string;
  };
  /** If client message had spelling mistakes/typos, what the AI understood */
  understoodIntent?: string;
  /** How the client wrote (English, Arabic, Manglish, Arabizi...) and what the assistant understood from it. */
  inputStyle?: { label: string; replyLang: Lang; understood: string[] };
}

/**
 * Writes a reply the way a person texts on WhatsApp: no letter-style greeting, no repeated
 * signature. The AI notice is added once, to the first message of a conversation only.
 */
export function wrapReply(body: string, lang: Lang, data: TrainingData, isFirst: boolean): string {
  const s = data.settings;
  if (!isFirst || !s.discloseAi) return body;
  const disclosure =
    lang === 'AR'
      ? `(هذه رسالة من المساعد الذكي لدى ${s.firmName}، ويتم إطلاع المحامي المختص على الأمور المهمة.)`
      : `(This is the AI assistant of ${s.firmName}. Your lawyer is kept informed of anything important.)`;
  return `${body}\n\n${disclosure}`;
}

/** Picks one of several natural phrasings, so the assistant does not repeat the same sentence. */
export function pickVariant(options: string[], seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return options[h % options.length];
}

/** Polite openings in English, Arabic, Arabic in English letters, Manglish and Hindi / Urdu. */
const GREETING_PATTERNS = [
  /^(hi+|hii+|hello+|helo+|hey+|hai|good\s*(morning|afternoon|evening)|greetings|namaskaram|namaste|salam(\s*alaikum)?|(assalamu?|asalam(u)?|assalam)\s*(alaikum|alaykum|aleykum)|marhaba+|mrhba|ahlan(\s*wa\s*sahlan)?)(\s+(there|sir|madam|mam|team|bro|bhai|habibi|chetta|chechi|brother|everyone|all))?[!.?,\s]*$/i,
  /^(مرحبا+|اهلا+|أهلا+|هلا+|هاي|هلو|السلام\s*عليكم|سلام\s*عليكم|صباح\s*الخير|مساء\s*الخير)[!.؟،,\s]*$/i,
];

/** Small talk that needs its own answer, not the opening welcome. */
function smallTalkReply(message: string, lang: Lang, firmName: string): string | null {
  const text = message.trim();
  if (
    /^(how\s*(are|r)\s*(you|u)(\s*doing)?|how'?s\s*it\s*going|kifak|kifek|keef\s*halak)(\s+(sir|madam|mam))?[!.?,\s]*$/i.test(text) ||
    /^(كيف\s*حالك|كيفك|شلونك)[!.؟،,\s]*$/i.test(text)
  ) {
    return lang === 'AR' ? 'بخير، شكراً لك. كيف يمكنني مساعدتك اليوم؟' : "I'm well, thank you. How can I help you today?";
  }
  if (
    /^(who\s+are\s+you|what\s+are\s+you)(\s+(sir|madam|mam))?[!.?,\s]*$/i.test(text) ||
    /^(مين\s*معي|من\s*معي|من\s*انت|من\s*أنت)[!.؟،,\s]*$/i.test(text)
  ) {
    return lang === 'AR'
      ? `أنا المساعد لدى ${firmName}. كيف يمكنني مساعدتك اليوم؟`
      : `I'm the assistant for ${firmName}. How can I help you today?`;
  }
  if (
    /^((hi|hello|hey)[\s,!.]*)?((i|we)\s+)?((need|want|would\s+like|require)\s+)?((some|your|an?)\s+)?((can|could|will)\s+(you|u)\s+)?(please\s+|pls\s+)?(help|assist|assistance|support)(\s+(me|us))?(\s+(please|pls|plz|sir|madam|mam))?[!.?,\s]*$/i.test(text) ||
    /^(ممكن\s+|هل\s+)?((احتاج|أحتاج|محتاج|محتاجة|اريد|أريد|ابغى|ابغي|ابي|أبي|ابا|عندي)\s+)?(مساعدة|مساعده|ساعدني|ساعدوني|تساعدني|تساعدوني|مساعدتك|مساعدتكم)(\s+(من\s+فضلك|لو\s+سمحت))?[!.؟،,\s]*$/.test(text)
  ) {
    return lang === 'AR'
      ? 'بالتأكيد، يسعدني مساعدتك. ما الموضوع الذي تحتاج المساعدة فيه؟'
      : 'Of course, I am happy to help. What do you need help with?';
  }
  if (/^(are\s+you\s+there|you\s+there)[!.?,\s]*$/i.test(text)) {
    return lang === 'AR' ? 'نعم، أنا هنا. كيف يمكنني مساعدتك؟' : "Yes, I'm here. How can I help you?";
  }
  return null;
}

const THANKS_PATTERNS = [
  /^((ok|okay|okk|alright|great)[\s,!.]+)?(thanks+|thnks+|thx|tnx|thankyou|thank\s*(you|u)(\s*so\s*much|\s*very\s*much)?|ty|ok(ay)?|okk+|great\s*thanks|appreciated|shukran|shukriya|nanni|jazakallah|jazak\s*allah)(\s+(sir|madam|mam|bro|bhai|habibi|chetta|chechi))?[!.?,\s]*$/i,
  /^(شكرا+|شكراً+(\s*جزيلا|\s*لك|\s*لكم)?|جزاكم\s*الله\s*خيرا|مشكور|ثانكس|ثانك\s*يو|يعطيك\s*العافية|تسلم|ممتاز|تمام)[!.؟،,\s]*$/i,
];

/**
 * Does a client word (possibly misspelled) appear in the target set?
 * Concepts (#invoice) must match exactly; plain words may differ by a spelling mistake.
 */
export function tokensMatchFuzzy(clientToken: string, targetSet: Set<string>): boolean {
  if (targetSet.has(clientToken)) return true;
  if (clientToken.startsWith('#') || clientToken.length < 5) return false;
  const maxDist = clientToken.length >= 8 ? 2 : 1;
  for (const k of targetSet) {
    if (k.startsWith('#')) continue;
    if (looksMisspelled(clientToken, k, maxDist)) return true;
  }
  return false;
}

/** Matches a client message to the single responsible staff member & WhatsApp line. */
export function matchStaffRoute(
  message: string,
  data: TrainingData
): Decision['routedStaff'] | undefined {
  const routes = (data.whatsappRoutes ?? []).filter((r) => r.enabled);
  if (routes.length === 0) return undefined;
  const chosen = bestStaffRoute(message, data) ?? routes[routes.length - 1];
  return {
    lineLabel: chosen.label,
    whatsappNumber: chosen.staffPhone?.trim() || chosen.whatsappNumber,
    staffName: chosen.staffName,
    staffRole: chosen.staffRole,
    staffContact: chosen.staffContact,
  };
}

/** The staff member whose case keywords best match the text, or undefined when none match. */
export function bestStaffRoute(message: string, data: TrainingData): WhatsAppRoute | undefined {
  const routes = (data.whatsappRoutes ?? []).filter((r) => r.enabled);
  const lex = lexiconFor(data);
  const msgTokens = conceptTokens(message, lex, true);
  const normMsg = normalize(message);

  let best: { route: WhatsAppRoute; hits: number } | null = null;
  for (const route of routes) {
    const keywords = route.caseTypes
      .split(/[,،|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const kwTokens = new Set(keywords.flatMap((kw) => conceptTokens(kw, lex, false)));
    let hits = 0;
    for (const kw of keywords) {
      const nkw = normalize(kw);
      if (nkw && normMsg.includes(nkw)) hits += 2;
    }
    for (const t of msgTokens) {
      if (tokensMatchFuzzy(t, kwTokens)) hits += 1;
    }
    // Uploaded details and the designation also count, so a CV can place a case even when the keywords miss it.
    const about = `${route.staffRole} ${route.profile ?? ''} ${(route.profileFiles ?? []).map((f) => f.text).join(' ')}`;
    if (about.trim()) {
      const profileTokens = new Set(conceptTokens(about, lex, false));
      let profileHits = 0;
      for (const t of msgTokens) {
        if (t.length >= 4 && tokensMatchFuzzy(t, profileTokens)) profileHits += 1;
      }
      hits += Math.min(profileHits, 6);
    }
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { route, hits };
    }
  }
  return best?.route;
}

/** The lawyer the AI would suggest for this case, with a short reason. */
export function suggestStaff(message: string, data: TrainingData): { route: WhatsAppRoute; reason: string } | undefined {
  const route = bestStaffRoute(message, data);
  if (!route) return undefined;
  const bits = [route.staffRole, route.caseTypes].filter(Boolean).join('. ');
  return { route, reason: bits.slice(0, 180) };
}

export function chunkDoc(text: string): string[] {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const out: string[] = [];
  for (const p of paras) {
    if (p.length <= 500) {
      out.push(p);
      continue;
    }
    let buf = '';
    for (const sentence of p.split(/(?<=[.!?؟])\s+/)) {
      if ((buf + ' ' + sentence).length > 450 && buf) {
        out.push(buf.trim());
        buf = sentence;
      } else {
        buf += ' ' + sentence;
      }
    }
    if (buf.trim()) out.push(buf.trim());
  }
  return out;
}

interface Candidate {
  id: string;
  lang: Lang;
  label: string;
  variants: string[];
  answer: (lang: Lang) => string;
  kind: 'qa' | 'example';
}

/** Taught Q&As and example conversations, as things a client message can match. */
function candidatesFor(data: TrainingData): Candidate[] {
  const out: Candidate[] = data.qas.map((qa) => ({
    id: qa.id,
    lang: qa.lang,
    label: qa.question,
    variants: qaVariants(qa),
    answer: (lang: Lang) => answerFor(qa, lang),
    kind: 'qa' as const,
  }));
  for (const ex of data.examples ?? []) {
    // Examples that depend on an earlier message, such as confirming a booked time, are never sent as they are.
    if (/https?:\/\/|\bbooked\b|تم حجز|محجوز/i.test(ex.reply)) continue;
    out.push({
      id: ex.id,
      lang: detectStyle(ex.client).replyLang,
      label: `Example: ${ex.client}`,
      variants: [ex.client],
      answer: () => ex.reply,
      kind: 'example',
    });
  }
  // These were written while only staff attended meetings.
  return data.settings.zoomVoiceAgent ? out.filter((c) => c.id !== 'team-meeting' && c.id !== 'ex-team-2') : out;
}

/** Works out the reply language: the client's own style, or just Arabic script versus not. */
function replyLanguage(message: string, style: StyleInfo, data: TrainingData): Lang {
  if (data.settings.mirrorStyle === false) return /[\u0600-\u06FF]/.test(message) ? 'AR' : 'EN';
  return style.replyLang;
}

export function askAssistant(message: string, data: TrainingData, isFirst: boolean): Decision {
  const s = data.settings;
  const style = detectStyle(message);
  const lang = replyLanguage(message, style, data);
  const lex = lexiconFor(data);
  const q = new Set(conceptTokens(message, lex, true));
  const understood = Array.from(q)
    .filter((t) => t.startsWith('#'))
    .map((t) => conceptLabel(lex, t));
  const wrap = (body: string) => wrapReply(body, lang, data, isFirst);
  const routedStaff = matchStaffRoute(message, data);
  const common = { lang, routedStaff, inputStyle: { label: style.label, replyLang: lang, understood } };

  const normMsg = normalize(message);
  const trimmedMsg = message.trim();

  // 0. Answer the words the client just sent. Small talk is not the same as a first hello.
  const smallTalk = smallTalkReply(trimmedMsg, lang, s.firmName);
  if (smallTalk) {
    return {
      ...common,
      kind: 'greeting',
      confidence: 1,
      body: smallTalk,
      reason: 'Answered the client’s small talk.',
      reply: wrap(smallTalk),
    };
  }

  if (GREETING_PATTERNS.some((rx) => rx.test(trimmedMsg))) {
    const body =
      lang === 'AR'
        ? isFirst
          ? `أهلاً بك في ${s.firmName}. كيف يمكنني مساعدتك اليوم؟`
          : 'نعم، أنا هنا. كيف يمكنني مساعدتك؟'
        : isFirst
          ? `Hello, and welcome to ${s.firmName}. How can I help you today?`
          : "Yes, I'm here. How can I help you?";
    return {
      ...common,
      kind: 'greeting',
      confidence: 1,
      body,
      reason: isFirst ? 'Welcomed the client and asked how to help.' : 'Answered a later hello without repeating the first welcome.',
      reply: wrap(body),
    };
  }

  if (THANKS_PATTERNS.some((rx) => rx.test(trimmedMsg))) {
    const body = pickVariant(
      lang === 'AR'
        ? ['على الرحب والسعة. لا تتردد في التواصل إذا احتجت أي شيء آخر.', 'العفو، يسعدنا خدمتك دائماً.']
        : [
            "You're most welcome. Please let me know if there is anything else I can help with.",
            'My pleasure. Feel free to reach out if you need anything further.',
          ],
      message
    );
    return {
      ...common,
      kind: 'greeting',
      confidence: 1,
      body,
      reason: 'Polite human-like closing / acknowledgement.',
      reply: wrap(body),
    };
  }

  // 1. Escalation topics always win. Matches the exact words, or the same meaning in any language.
  const hit = data.escalateTopics.find((t) => {
    if (normMsg.includes(normalize(t))) return true;
    const topicTokens = conceptTokens(t, lex, false);
    return topicTokens.length > 0 && topicTokens.every((x) => tokensMatchFuzzy(x, q));
  });
  if (hit) {
    return {
      ...common,
      kind: 'escalated',
      confidence: 1,
      reason: `Matched escalation topic "${hit}" — routed only to ${routedStaff?.staffName ?? 'assigned lawyer'}`,
      reply: wrap(lang === 'AR' ? s.escalationAr : s.escalationEn),
    };
  }

  // 2. Best taught answer (question, other phrasings, example conversations)
  let best: { cand: Candidate; score: number } | null = null;
  const plainMsg = plainText(message);
  // "I sent the documents" is about this chat, so the AI reads it in context.
  const sendingDocs =
    q.has('#document') && q.size === 1 && /\b(sent|send|sending|attach|attached|uploaded|forwarded)\b|ارسلت|أرسلت|ارسل|أرسل|ارسلوا/i.test(message);
  if (plainMsg && !sendingDocs) {
    for (const cand of candidatesFor(data)) {
      let score = 0;
      for (const v of cand.variants) {
        // The very same wording beats another entry that only shares its meaning.
        if (plainText(v) === plainMsg) score = 1.1;
        else score = Math.max(score, matchScore(q, taughtConcepts(v, lex)));
      }
      if (cand.kind === 'example') {
        if (score < 0.75) continue;
        score -= 0.05;
      }
      if (!score) continue;
      // When two entries match equally well (for example the English and Arabic version), prefer the client's language.
      const adjusted = score + (cand.lang === lang ? 0.02 : 0);
      const bestAdjusted = best ? best.score + (best.cand.lang === lang ? 0.02 : 0) : -1;
      if (adjusted > bestAdjusted) best = { cand, score };
    }
  }
  const qaReply = (b: { cand: Candidate; score: number }): Decision => {
    const answer = b.cand.answer(lang);
    return {
      ...common,
      kind: 'qa',
      confidence: Math.min(1, b.score),
      sourceLabel: b.cand.label,
      sourceId: b.cand.id,
      matchedAnswer: answer,
      reply: wrap(answer),
    };
  };
  if (best && best.score >= 0.75) return qaReply(best);

  // 3. Meeting request (any language). A clearly matching taught answer already won above.
  const clientWillCall = /\b(i|we)('ll|\s+will|\s+shall|\s+am going to)\s+(call|ring|phone)\b/i.test(message);
  const wantsMeeting =
    (q.has('#meeting') && !clientWillCall) ||
    (q.has('#book') && q.has('#consultation')) ||
    /\b(speak|talk|chat)\s+(to|with)\s+(someone|somebody|anyone|(a|an|the|your|one of your)\s+(team|lawyer|advocate|consultant|member|person|staff))/i.test(message) ||
    /(أتحدث|اتحدث|أتكلم|اتكلم|أكلم|اكلم)\s+(مع|إلى|الى)?\s*(أحد|احد|شخص|فريق|الفريق|محامي|المحامي)/.test(message);
  if (wantsMeeting) {
    return {
      ...common,
      kind: 'scheduling',
      confidence: 0.9,
      reason: `Meeting request detected — assigned to ${routedStaff?.staffName ?? 'scheduling coordinator'}`,
      reply: wrap(
        lang === 'AR'
          ? /فريق/.test(s.schedulingAr) ? s.schedulingAr : DEFAULT_SETTINGS.schedulingAr
          : /\bteam\b/i.test(s.schedulingEn) ? s.schedulingEn : DEFAULT_SETTINGS.schedulingEn
      ),
    };
  }

  if (best && best.score >= 0.45) return qaReply(best);

  // 4. Uploaded documents (spelling mistakes and other languages handled by concepts)
  let bestChunk: { doc: TrainingDoc; text: string; score: number } | null = null;
  if (q.size >= 2 && !(q.has('#case') && q.has('#status'))) {
    for (const doc of data.docs) {
      // Articles are background reading for the AI, not replies to send as they are.
      if (doc.source === 'Articles') continue;
      for (const chunk of chunkDoc(doc.text)) {
        const k = taughtConcepts(chunk, lex);
        let overlap = 0;
        q.forEach((t) => {
          if (tokensMatchFuzzy(t, k)) overlap++;
        });
        if (overlap < 2) continue;
        const score = overlap / q.size;
        if (!bestChunk || score > bestChunk.score) bestChunk = { doc, text: chunk, score };
      }
    }
  }
  if (bestChunk && bestChunk.score >= 0.55) {
    return {
      ...common,
      kind: 'document',
      confidence: Math.min(1, bestChunk.score * 0.85),
      sourceLabel: bestChunk.doc.title,
      sourceId: bestChunk.doc.id,
      matchedAnswer: bestChunk.text,
      reply: wrap(bestChunk.text),
    };
  }

  // 5. Unknown: hand over to the single assigned lawyer/staff
  return {
    ...common,
    kind: 'unknown',
    confidence: best ? best.score : 0,
    reason: `No taught answer or document matches — routed privately to ${routedStaff?.staffName ?? 'assigned lawyer'}`,
    reply: wrap(lang === 'AR' ? s.fallbackAr : s.fallbackEn),
  };
}

/* ------------------------------------------------------------------ */
/* Exports                                                             */
/* ------------------------------------------------------------------ */

/** One taught Q&A as text for an AI: the question, other ways it is asked, the answer, and extras. */
export function qaPromptText(q: QA): string {
  const lines = [`Q (${q.lang} · ${q.category}): ${q.question}`];
  if (q.aliases?.length) lines.push(`Also asked as: ${q.aliases.join(' | ')}`);
  lines.push(`A: ${q.answer}`);
  if (q.translation?.trim()) {
    lines.push(`A (${q.lang === 'EN' ? 'Arabic' : 'English'} version): ${q.translation.trim()}`);
  }
  if (q.followUp?.trim()) lines.push(`Then ask: ${q.followUp.trim()}`);
  return lines.join('\n');
}

/** How the assistant should handle mixed languages and writing styles. */
export function languageRules(d: TrainingData): string[] {
  const s = d.settings;
  return [
    `LANGUAGES & WRITING STYLES`,
    `- Clients write in English, Arabic, English and Arabic mixed in one message, Arabic typed in English letters ("Arabizi", for example 3ayez, fatora, mawid, kif adfa3), Manglish (Malayalam typed in English letters, for example "invoice engane pay cheyyum", "appointment venam"), and Hindi or Urdu typed in English letters. Understand all of them fully, including spelling mistakes.`,
    s.mirrorStyle
      ? `- Reply the way the client writes, like a real person would: Arabic to Arabic, English to English, the main language when they mix, and clear, professional English to Manglish or Hindi / Urdu. Keep any English terms the client used, such as "invoice" or "documents".`
      : `- Reply in Arabic if the client writes Arabic letters, otherwise in English.`,
    s.arabicStyle === 'gulf'
      ? `- Arabic replies: courteous, professional Arabic with a natural Gulf (Emirati) tone, as a respected law firm writes on WhatsApp. No slang, and not stiff letter Arabic either.`
      : `- Arabic replies: clear, simple Modern Standard Arabic. Respectful and easy to read.`,
    `- When a taught answer exists in only one language, give the same facts in the client's language. Never change the facts, amounts, names, or dates.`,
    `- Never comment on the client's spelling or language. Just answer.`,
  ];
}

/** The firm's own word meanings, as text for an AI. */
export function glossaryLines(d: TrainingData): string[] {
  if (!d.glossary?.length) return [];
  return [
    `FIRM WORD MEANINGS (these words mean the same thing)`,
    ...d.glossary.map((g) => `- ${g.terms.join(' = ')}`),
    ``,
  ];
}

/** Example chats that show how the firm talks, as text for an AI. */
export function exampleLines(d: TrainingData): string[] {
  if (!d.examples?.length) return [];
  return [
    `EXAMPLES OF HOW THE FIRM TALKS (copy this voice, length and warmth; do not copy the facts into other answers)`,
    ...d.examples
      .filter((x) => !(d.settings.zoomVoiceAgent && x.id === 'ex-team-2'))
      .slice(0, 20)
      .map((x) => `Client: ${x.client}\nReply: ${x.reply}`),
    ``,
  ];
}

export function buildSystemPrompt(d: TrainingData): string {
  const s = d.settings;
  const rules = d.customRules.filter((r) => r.enabled && !(s.zoomVoiceAgent && r.id === 'rule-team-meetings')).map((r) => `- ${r.text}`);
  const realQas = d.qas.filter((q) => !q.sample);
  const qasToInclude = realQas.length > 0 ? realQas : d.qas;
  const qaBlock = qasToInclude.map(qaPromptText).join('\n\n');
  const docBlock = d.docs
    .map((doc) => `### Document: ${doc.title} (${doc.lang})\n${doc.text.slice(0, 6000)}`)
    .join('\n\n');
  const routesBlock = (d.whatsappRoutes ?? [])
    .filter((r) => r.enabled)
    .map(
      (r) =>
        `- ${r.label} (${r.whatsappNumber}) → Route ONLY to ${r.staffName} (${r.staffRole}, ${r.staffContact}) when chat involves: ${r.caseTypes}`
    )
    .join('\n');

  return [
    `You are ${s.assistantName}, the human-like AI receptionist and legal client assistant of ${s.firmName}, a law firm in the UAE.`,
    ``,
    `SPELLING MISTAKES & TYPO TOLERANCE`,
    `- Clients frequently write with spelling mistakes, typos, voice-to-text errors, or mixed Arabic/English (e.g., "documnts", "consltation", "invioce").`,
    `- Always infer the client's true meaning despite any spelling or grammar mistakes, and answer their question smoothly without criticizing their spelling.`,
    ``,
    `MULTI-WHATSAPP LINES & STRICT STAFF ROUTING (ISOLATION)`,
    `- Every incoming client chat must be routed ONLY to the single assigned staff member responsible for that case or WhatsApp line. Never broadcast case details to other staff:`,
    routesBlock || '(default reception routing)',
    ``,
    ...languageRules(d),
    ``,
    `PROFESSIONAL TONE`,
    `- Write like an experienced client-relations officer at a respected UAE law firm: courteous, clear, calm and helpful.`,
    `- Be ${s.formality === 'formal' ? 'professional and respectful' : 'warm, friendly and professional'}. Never casual, never slang, never emojis.`,
    `- WhatsApp length: 2 to 4 short sentences. No letter-style greeting such as "Dear client", and no signature on routine replies.`,
    `- Answer the question first, precisely. Avoid filler openings such as "Certainly!" or "Great question".`,
    `- Use the client's name only if they gave it. Never use bullet points or headings in a chat reply.`,
    s.discloseAi
      ? `- In the first message of a conversation, say briefly that you are the firm's AI assistant and a lawyer reviews important matters.`
      : '',
    ``,
    `HOW TO RESEARCH & ANSWER`,
    `- Research the APPROVED Q&A and UPLOADED DOCUMENTS below first to answer the client's question accurately and immediately.`,
    `- If the client greets you ("Hi", "Hello", "السلام عليكم"), welcome them warmly and explain how you can help (appointments, required documents, invoices, or connecting them with their lawyer).`,
    `- If the answer is not in the approved knowledge, do not guess. Use this reply: "${s.fallbackEn}"`,
    ``,
    `ALWAYS HAND OVER TO A LAWYER when the client's message is about:`,
    ...d.escalateTopics.map((t) => `- ${t}`),
    `Then reply: "${s.escalationEn}"`,
    ``,
    `MEETINGS & AUTO-SCHEDULING`,
    `- Every meeting or call is with the firm's own people. Describe it to the client as a meeting with "our team" and never say that you or an AI will attend it.`,
    `- If the client asks for a meeting or call, reply along these lines: "${s.schedulingEn}"`,
    `- Offer only times that are free in the lawyer's calendar, then create the Zoom meeting and send the link.`,
    ``,
    `FIRM RULES`,
    ...rules,
    ``,
    ...glossaryLines(d),
    ...exampleLines(d),
    `APPROVED QUESTIONS & ANSWERS`,
    qaBlock || '(none added yet)',
    ``,
    docBlock ? `UPLOADED DOCUMENTS & POLICIES\n\n${docBlock}` : '',
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}

const csvCell = (v: string) => `"${v.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;

export function buildQaCsv(d: TrainingData): string {
  const rows = [
    ['question', 'answer', 'language', 'category', 'other_phrasings', 'answer_other_language', 'follow_up']
      .map(csvCell)
      .join(','),
  ];
  d.qas
    .filter((q) => !q.sample)
    .forEach((q) =>
      rows.push(
        [
          q.question,
          q.answer,
          q.lang,
          q.category,
          (q.aliases ?? []).join(' | '),
          q.translation ?? '',
          q.followUp ?? '',
        ]
          .map(csvCell)
          .join(',')
      )
    );
  return '\uFEFF' + rows.join('\r\n');
}

export interface ReadinessItem {
  id: string;
  label: string;
  hint: string;
  progress: number; // 0..1
  tab: 'teach' | 'test' | 'review' | 'export';
}

export function computeReadiness(d: TrainingData): { score: number; items: ReadinessItem[] } {
  const real = d.qas.filter((q) => !q.sample);
  const en = real.filter((q) => q.lang === 'EN').length;
  const ar = real.filter((q) => q.lang === 'AR').length;
  const newCorrections = d.corrections.filter((c) => c.status === 'new').length;
  const items: ReadinessItem[] = [
    {
      id: 'qa',
      label: 'Teach 10 real questions & answers',
      hint: `${Math.min(real.length, 10)} / 10 added (sample entries do not count)`,
      progress: Math.min(real.length, 10) / 10,
      tab: 'teach',
    },
    {
      id: 'lang',
      label: 'Cover both Arabic and English',
      hint: `${Math.min(ar, 3)} / 3 Arabic · ${Math.min(en, 3)} / 3 English`,
      progress: (Math.min(ar, 3) + Math.min(en, 3)) / 6,
      tab: 'teach',
    },
    {
      id: 'words',
      label: 'Teach how clients really write (other phrasings, word meanings, example chats)',
      hint: `${real.filter((x) => (x.aliases?.length ?? 0) > 0).length} Q&As with other phrasings · ${
        d.glossary?.length ?? 0
      } word meanings · ${d.examples?.length ?? 0} example chats`,
      progress:
        Math.min(
          6,
          real.filter((x) => (x.aliases?.length ?? 0) > 0).length +
            (d.glossary?.length ?? 0) +
            (d.examples?.length ?? 0)
        ) / 6,
      tab: 'teach',
    },
    {
      id: 'doc',
      label: 'Add a document (policy, FAQ, guide)',
      hint: d.docs.length ? `${d.docs.length} added` : 'None yet',
      progress: d.docs.length ? 1 : 0,
      tab: 'teach',
    },
    {
      id: 'tone',
      label: 'Set your tone and signature',
      hint: d.settings.signatureEn.trim() && d.settings.signatureAr.trim() ? 'Done' : 'Add both signatures',
      progress: d.settings.signatureEn.trim() && d.settings.signatureAr.trim() ? 1 : 0.4,
      tab: 'teach',
    },
    {
      id: 'esc',
      label: 'Choose topics the AI must hand to a lawyer',
      hint: `${Math.min(d.escalateTopics.length, 5)} / 5 topics`,
      progress: Math.min(d.escalateTopics.length, 5) / 5,
      tab: 'teach',
    },
    {
      id: 'test',
      label: 'Test it with 5 client messages',
      hint: `${Math.min(d.testCount, 5)} / 5 tested`,
      progress: Math.min(d.testCount, 5) / 5,
      tab: 'test',
    },
    {
      id: 'review',
      label: 'Review lawyer corrections',
      hint: newCorrections ? `${newCorrections} waiting` : 'Nothing waiting',
      progress: newCorrections ? 0.3 : 1,
      tab: 'review',
    },
    {
      id: 'export',
      label: 'Export to Relevance AI',
      hint: d.exported ? 'Exported' : 'Not exported yet',
      progress: d.exported ? 1 : 0,
      tab: 'export',
    },
  ];
  const score = Math.round((items.reduce((a, i) => a + i.progress, 0) / items.length) * 100);
  return { score, items };
}
