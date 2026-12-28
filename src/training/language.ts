/**
 * Language layer: how clients really write on WhatsApp in the UAE.
 *
 * Clients mix English and Arabic, type Arabic in Latin letters ("Arabizi": 3ayez, fatora),
 * type Malayalam in Latin letters ("Manglish": invoice engane pay cheyyum) or Hindi/Urdu in
 * Latin letters ("Hinglish"). This file does two jobs:
 *
 *  1. detectStyle(): works out how the client is writing and which language to answer in.
 *  2. conceptTokens(): turns a message into language-free "concepts" (for example the words
 *     invoice, bill, فاتورة and fatora all become #invoice), so one taught answer serves
 *     every way of asking it.
 *
 * The built-in word list is a practical starting point for a law office, not a full
 * dictionary. Staff add their own words in the Glossary and they work the same way.
 */

/* ------------------------------------------------------------------ */
/* Text normalisation and tokenising                                   */
/* ------------------------------------------------------------------ */

const AR_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(AR_DIACRITICS, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه');
}

/** Filler words that carry no meaning in any of the supported ways of writing. */
export const STOP = new Set<string>([
  // English
  'the', 'a', 'an', 'is', 'are', 'was', 'be', 'to', 'of', 'and', 'or', 'for', 'in', 'on', 'at',
  'my', 'me', 'i', 'you', 'your', 'we', 'our', 'can', 'could', 'would', 'how', 'what', 'when',
  'do', 'does', 'did', 'it', 'this', 'that', 'with', 'about', 'please', 'hi', 'hello',
  'hey', 'there', 'here', 'help', 'helping', 'assist', 'assistance', 'support', 'need', 'want',
  'would', 'will', 'shall', 'should', 'may', 'might', 'have', 'has', 'had', 'am', 'get', 'got',
  'give', 'tell', 'know', 'like', 'some', 'any', 'more', 'also', 'just', 'from', 'by', 'as',
  'if', 'so', 'but', 'not', 'no', 'yes', 'ok', 'okay', 'thanks', 'thank', 'who', 'why', 'which',
  'your', 'yours', 'us', 'them', 'they', 'he', 'she', 'his', 'her', 'its', 'im', 'am', 'pls', 'plz',
  'kindly', 'info', 'information', 'detail', 'question', 'query', 'inquiry', 'enquiry', 'ask',
  'regarding', 'related', 'provide', 'offer', 'handle', 'prepare', 'matter', 'thing', 'something',
  'anything', 'someone', 'somebody', 'anyone', 'one', 'than', 'then', 'now', 'again', 'really',
  'good', 'fine', 'sure', 'maybe', 'done', 'sent', 'send', 'check', 'see', 'look', 'sorry', 'wait',
  'alright', 'well', 'much', 'many', 'very', 'too', 'into', 'up', 'out', 'all', 'other',
  'doe', 'thi', 'ha', 'wa', 'ye', 'were', 'been', 'being', 'its', 'their', 'those', 'these',
  'take', 'make', 'let', 'also', 'really', 'someone', 'anyone', 'always', 'alway', 'us',
  // Arabic
  'في', 'من', 'علي', 'الي', 'عن', 'هل', 'ما', 'هو', 'هي', 'ان', 'او', 'مع', 'هذا', 'هذه',
  'كيف', 'متي', 'ماذا', 'لي', 'انا', 'لدي', 'اريد', 'ابغي', 'ابي', 'وين', 'شو', 'ايش', 'لو',
  'مساعده', 'ساعدني', 'ساعدوني', 'تساعدني', 'تساعدوني', 'مساعدتك', 'مساعدتكم', 'احتاج', 'محتاج',
  'محتاجه', 'ممكن', 'عندي', 'عندكم', 'نعم', 'لا', 'شكرا', 'مرحبا', 'اهلا', 'هلا', 'انت', 'انتم',
  'لك', 'لكم', 'معك', 'معكم', 'منكم', 'منك', 'شي', 'شيء', 'سوال', 'سؤال', 'استفسار', 'معلومات',
  'تفاصيل', 'ممكن', 'اقدر', 'تقدر', 'تقدرون', 'يمكن', 'يمكنني', 'يمكنك', 'يمكنكم', 'ابا', 'ودي',
  'بدي', 'اعرف', 'ابغي', 'ابغا', 'عندنا', 'لديكم', 'لديك', 'تمام', 'بكره', 'غدا',
  // Arabic in Latin letters
  'ana', 'enta', 'enti', 'ya', 'shu', 'esh', 'eish', 'lazem', 'mumkin', 'yalla', 'habibi',
  'wallah', 'samaht', 'fadlak', 'el',
  // Manglish (Malayalam in Latin letters)
  'aanu', 'aano', 'ennu', 'ente', 'njan', 'njaan', 'ningal', 'venam', 'venamo', 'undo', 'illa',
  'enthu', 'enthanu', 'enthaanu', 'engane', 'cheyyam', 'cheyyan', 'cheyyuka', 'cheyyum', 'oru',
  'onnu', 'ee', 'athu', 'ivide', 'evide', 'sir', 'madam', 'und', 'cheyyanam', 'tharumo', 'aayi', 'enthellam',
  // Hindi / Urdu in Latin letters
  'kya', 'hai', 'hain', 'kaise', 'kab', 'kahan', 'chahiye', 'mujhe', 'mera', 'meri', 'aap',
  'karna', 'karo', 'kijiye', 'batao', 'bataiye', 'bhai', 'ka', 'ki', 'ke', 'karwana',
]);

export function stemToken(t: string): string {
  if (/^(وال|بال|فال|كال)/.test(t) && t.length > 5) return t.slice(3);
  if (t.startsWith('لل') && t.length > 4) return t.slice(2);
  if (t.startsWith('ال') && t.length > 3) return t.slice(2);
  if (/^[a-z]+$/.test(t) && t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
  return t;
}

/** Splits into stemmed words, with nothing removed (phrases still need the small words). */
function splitStem(norm: string): string[] {
  return norm
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(stemToken);
}

/** Meaningful words only. Misspellings are handled later by fuzzy matching. */
export function rawTokens(s: string): string[] {
  return normalizeText(s)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .filter((t) => !STOP.has(t))
    .map(stemToken)
    .filter((t) => t.length >= 2 && !STOP.has(t));
}

/** Edit distance, used so spelling mistakes ("documnts", "invioce") still match. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
      prev = temp;
    }
  }
  return dp[a.length];
}

/* ------------------------------------------------------------------ */
/* Built-in meanings (same idea in English, Arabic, Arabizi, Manglish) */
/* ------------------------------------------------------------------ */

/** concept name -> every way of writing it. Entries with spaces are phrases. */
const BUILT_IN: Record<string, string[]> = {
  invoice: [
    'invoice', 'invoices', 'bill', 'billing', 'receipt',
    'فاتورة', 'فواتير', 'فاتورتي', 'انفويس', 'انفوايس',
    'fatora', 'fatoura', 'fatoora', 'fatura',
  ],
  pay: [
    'pay', 'paid', 'payment', 'payments', 'paying', 'installment', 'installments',
    'ادفع', 'دفع', 'الدفع', 'ادفعها', 'اسدد', 'سداد', 'تسديد', 'دفعة',
    'adfa3', 'dafa3', 'daf3', 'tasdid', 'sadad',
  ],
  money: [
    'money', 'cash', 'amount', 'paisa', 'paise', 'kaasu', 'kaashu',
    'فلوس', 'مبلغ', 'فلوسي', 'flous', 'floos', 'fulus',
  ],
  cost: [
    'cost', 'price', 'prices', 'fee', 'fees', 'charge', 'charges', 'rate', 'rates', 'quote',
    'quotation', 'how much',
    'تكلفة', 'سعر', 'اسعار', 'رسوم', 'اتعاب', 'كم', 'بكم', 'كم السعر',
    'sa3r', 'so3r', 's3r', 'rusoom', 'rusum', 'a3tab', 'bkam', 'bikam', 'kitna', 'kitne',
    'ethra', 'ethre', 'ettra',
  ],
  document: [
    'document', 'documents', 'doc', 'docs', 'paper', 'papers', 'paperwork', 'attachment',
    'attachments',
    'مستند', 'مستندات', 'وثيقة', 'وثائق', 'اوراق', 'ورقة', 'اوراقي', 'دوكيومنت', 'دوكمنت',
    'دوكيومنتس',
    'mustanad', 'mustanadat', 'wathaiq', 'wathiqa', 'awraq', 'awra2', 'wara2', 'rekha',
    'rekhakal', 'kagaz', 'kaghaz', 'dastavez', 'dastaveez',
  ],
  passport: [
    'passport', 'passports', 'جواز', 'جواز سفر', 'باسبور', 'جوازي', 'jawaz', 'jawaz safar',
    'basbor', 'pasbor', 'pasport',
  ],
  emiratesid: [
    'emirates id', 'id', 'eid', 'هوية', 'هوية اماراتية', 'الهوية', 'هويتي', 'hawiya', 'huwiya',
    'houwiya', 'hawiyya', 'hawia',
  ],
  meeting: [
    'meeting', 'meetings', 'meet', 'appointment', 'appointments', 'schedule', 'scheduled', 'slot',
    'slots', 'call', 'calls', 'zoom', 'call me', 'can we meet', 'we can meet', 'meet next', 'book me',
    'book a meeting', 'book a call', 'arrange a call', 'set up a call',
    'اجتماع', 'اجتماعات', 'موعد', 'مواعيد', 'ميتنج', 'ابوينتمنت', 'لقاء', 'مقابلة', 'مكالمة', 'زوم',
    'ejtema3', 'ijtima3', 'ijtima', 'maw3ed', 'maw3id', 'mawid', 'mawed', 'mo3ed', 'mow3id', 'liqa',
    'liqaa', 'liqa2', 'mukalama', 'mulaqat', 'mulaqaat', 'milna',
  ],
  book: [
    'book', 'booking', 'reserve', 'reservation', 'حجز', 'احجز', 'حجزي', 'hajz', '7ajz', 'hajiz',
    'ihjiz',
  ],
  consultation: [
    'consultation', 'consultations', 'consult', 'consulting', 'advice', 'advise', 'opinion',
    'استشارة', 'استشارات', 'مشورة', 'نصيحة', 'راي', 'رايكم',
    'istishara', 'estishara', 'mashwara', 'nasiha', 'upadesham', 'sallah',
  ],
  legal: [
    'legal', 'law', 'laws', 'legally', 'قانون', 'قانوني', 'قانونية', 'قانونيا',
    'qanun', 'qanoon', 'qanuni', 'qanooni',
  ],
  case: [
    'case', 'cases', 'kes', 'kesu', 'قضية', 'قضايا', 'قضيتي', 'كيس',
    'qadiya', 'qadiyya', 'kadiya', 'qadia', 'mukadma', 'mukadama', 'mamla',
  ],
  status: [
    'status', 'update', 'updates', 'progress', 'news', 'latest', 'follow up',
    'حالة', 'وضع', 'مستجدات', 'تحديث', 'ستاتس', 'ابديت',
    'hala', 'halat', '7ala', '7alat', 'mustajadat', 'enthayi', 'enthaayi', 'kya hua',
    'what happened',
  ],
  hearing: [
    'hearing', 'hearings', 'session', 'court date', 'جلسة', 'جلسات', 'موعد الجلسة',
    'jalsa', 'jalsah', 'tareekh', 'tarikh',
  ],
  court: [
    'court', 'courts', 'tribunal', 'محكمة', 'mahkama', 'mahkamah', 'mahkame', 'kodathi', 'adalat',
    'adaalat',
  ],
  lawyer: [
    'lawyer', 'lawyers', 'advocate', 'attorney', 'solicitor', 'counsel', 'محامي', 'محامين',
    'محامية', 'وكيل', 'mohami', 'muhami', 'vakil', 'wakeel', 'wakil', 'vakkeel',
  ],
  poa: [
    'poa', 'power of attorney', 'توكيل', 'توكيلات', 'tawkeel', 'tawkil', 'tawkeal', 'wakala',
  ],
  contract: [
    'contract', 'contracts', 'agreement', 'agreements', 'عقد', 'عقود', 'اتفاقية',
    'aqd', '3aqd', 'a3qd', '3uqood',
  ],
  visa: [
    'visa', 'visas', 'residency', 'residence', 'فيزا', 'اقامة', 'تاشيرة', 'iqama', 'iqamah',
    'taasheera', 'tashira', 'fiza',
  ],
  urgent: [
    'urgent', 'urgently', 'asap', 'emergency', 'immediately', 'عاجل', 'مستعجل', 'طارئ', 'ضروري',
    '3ajil', '3ajel', '3ajl', 'mosta3jel', 'musta3jil', 'jaldi', 'fauran', 'udane',
  ],
  complaint: [
    'complaint', 'complaints', 'complain', 'complaining', 'grievance', 'شكوى', 'شكاوى',
    'shakwa', 'shakwaa', 'shikayat', 'shikayath', 'paraathi', 'parathi',
  ],
  refund: [
    'refund', 'refunds', 'refunded', 'money back', 'استرداد', 'استرجاع', 'istirdad', 'istirjaa',
    'paisa wapas', 'wapas',
  ],
  lawsuit: ['sue', 'suing', 'sued', 'lawsuit', 'دعوى', 'da3wa', 'daawa'],
};

/** Words that give away how someone is writing (used to pick the reply style). */
const ARABIZI_MARKERS = new Set([
  'habibi', 'habibti', 'inshallah', 'insha', 'allah', 'mashallah', 'wallah', 'yalla', 'shukran',
  'afwan', 'marhaba', 'ahlan', 'sahlan', 'lazem', 'mumkin', 'shu', 'esh', 'eish', 'kifak', 'kifek',
  'keef', 'kif', 'tfaddal', 'tafadal', 'mashi', 'tamam', 'fatora', 'fatoura', 'mawid', 'mawed',
  'jawaz', 'hawiya', 'qadiya', 'mohami', 'tawkeel', 'istishara', 'salam', 'assalamu', 'alaikum',
]);
const MANGLISH_MARKERS = new Set([
  'aanu', 'aano', 'ente', 'ningal', 'njan', 'njaan', 'venam', 'venamo', 'undo', 'illa', 'enthu',
  'enthanu', 'enthaanu', 'engane', 'evide', 'ethra', 'eppo', 'eppol', 'cheyyam', 'cheyyan',
  'cheyyuka', 'cheyyum', 'ariyikkamo', 'parayamo', 'sheri', 'nanni', 'namaskaram', 'ayyo', 'ippo',
  'ippol', 'innu', 'naale', 'enthayi', 'enthaayi', 'kesu', 'vakkeel', 'kodathi', 'udane',
  'paraathi', 'kaasu', 'rekha', 'rekhakal', 'upadesham', 'evideya', 'entha', 'tharumo', 'enthellam',
  'cheyyanam', 'kittiyilla', 'kittumo', 'ayakkanam', 'aayi', 'vaadaka', 'sambalam',
]);
const HINGLISH_MARKERS = new Set([
  'kya', 'hai', 'hain', 'kaise', 'kab', 'kahan', 'kitna', 'kitne', 'chahiye', 'mujhe', 'mera',
  'meri', 'aap', 'shukriya', 'acha', 'accha', 'theek', 'nahi', 'karna', 'karo', 'kijiye', 'batao',
  'bataiye', 'bhai', 'kagaz', 'vakil', 'mulaqat', 'tareekh', 'mamla', 'paisa', 'jaldi', 'namaste',
  'karwana', 'kholni', 'bhejna', 'mahine', 'mili', 'gaya', 'raha', 'hoga', 'sambhalna',
]);

/* ------------------------------------------------------------------ */
/* Lexicon: built-in meanings plus the firm's own glossary             */
/* ------------------------------------------------------------------ */

export interface GlossaryLike {
  id: string;
  terms: string[];
}

export interface Lexicon {
  words: Map<string, string>;
  phrases: { text: string; concept: string; parts: string[] }[];
  labels: Map<string, string>;
  signature: string;
}

let knownWords = new Set<string>();

/** Words the firm itself uses are real words, so they are never treated as spelling mistakes. */
export function setKnownWords(words: Set<string>) {
  knownWords = words;
}

function phraseText(s: string): string {
  return normalizeText(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function addTerm(lex: Lexicon, term: string, concept: string) {
  const text = phraseText(term);
  if (!text) return;
  if (text.includes(' ')) {
    lex.phrases.push({ text, concept, parts: splitStem(text) });
  } else {
    const w = stemToken(text);
    if (!lex.words.has(w)) lex.words.set(w, concept);
  }
}

export function buildLexicon(glossary: GlossaryLike[] = []): Lexicon {
  const lex: Lexicon = {
    words: new Map(),
    phrases: [],
    labels: new Map(),
    signature: JSON.stringify(glossary.map((g) => [g.id, g.terms])),
  };
  for (const [concept, terms] of Object.entries(BUILT_IN)) {
    lex.labels.set(`#${concept}`, concept);
    for (const t of terms) addTerm(lex, t, `#${concept}`);
  }
  // Longest phrases first so "power of attorney" wins over shorter ones.
  lex.phrases.sort((a, b) => b.text.length - a.text.length);

  for (const g of glossary) {
    const terms = g.terms.map((t) => t.trim()).filter(Boolean);
    if (terms.length === 0) continue;
    // If any term already means something built in, join that meaning instead of making a new one.
    let concept = `#g:${g.id}`;
    for (const t of terms) {
      const text = phraseText(t);
      const existing = text.includes(' ')
        ? lex.phrases.find((p) => p.text === text)?.concept
        : lex.words.get(stemToken(text));
      if (existing) {
        concept = existing;
        break;
      }
    }
    if (!lex.labels.has(concept)) lex.labels.set(concept, terms[0]);
    for (const t of terms) {
      const text = phraseText(t);
      if (text.includes(' ')) {
        lex.phrases.unshift({ text, concept, parts: splitStem(text) });
      } else {
        // The firm's own words win over the built-in list.
        lex.words.set(stemToken(text), concept);
      }
    }
  }
  lex.phrases.sort((a, b) => b.text.length - a.text.length);
  return lex;
}

let cachedLexicon: Lexicon | null = null;

export function getLexicon(glossary: GlossaryLike[] = []): Lexicon {
  const sig = JSON.stringify(glossary.map((g) => [g.id, g.terms]));
  if (!cachedLexicon || cachedLexicon.signature !== sig) cachedLexicon = buildLexicon(glossary);
  return cachedLexicon;
}

/** Real words that look like a misspelling of another word, such as contact and contract. */
const REAL_WORDS = new Set(
  (
    'contact content context connect correct collect confirm report service change client count small ' +
    'these think assistant extra language package resident updated office officer order owner person ' +
    'place policy point power process problem property ready reason receive record reply request result ' +
    'review right share start state still today tomorrow total travel until value visit where while ' +
    'write after agent agree allow answer apply around arrive attend before being better bring build ' +
    'business cancel cause child choose claim clear close company complete country course cover create ' +
    'decide delay during early email employee employer enough enter event every exact expect explain ' +
    'family father final first follow found friend future general going great group happen happy health ' +
    'house issue later learn leave letter level limit local located location manage manager market ' +
    'member message minute month morning mother never night notice number online opening option outside ' +
    'party people phone police possible present previous private project proof protect quick reach ' +
    'recent refer register remain remove renew rental repeat require required return salary school ' +
    'second section security since speak special staff statement street student subject suggest system ' +
    'taken taking tenant their think those three through together trade transfer trust trying understand ' +
    'using valid video waiting whether whose within without working wrong formation address account ' +
    'action actual actually already always application approval approve arrange available balance ' +
    'because become believe benefit between branch brother called calling cannot capital center centre ' +
    'certain certificate chance choice citizen citizenship civil closed coming commercial common ' +
    'condition confidential corporate credit crime criminal current customer damage decision degree ' +
    'depend difference different direct discuss dispute divorce doctor doing driver driving dubai ' +
    'either emirate employment english arabic estate evening everyone everything evidence example ' +
    'experience expert expire expired failed finance financial finish foreign formal forward founder ' +
    'fraud friday monday tuesday wednesday thursday saturday sunday government guarantee guidance guide ' +
    'having history holiday hospital hotel husband identity illegal income injury insurance ' +
    'international investment investor involved judge knowledge labour labor landlord license licence ' +
    'limited listen little living looking mainland management marriage married medical mention missing ' +
    'mistake mobile moment monthly moving myself national nationality necessary needed negotiate ' +
    'negotiation normal nothing obtain official original overseas ownership parent partner partnership ' +
    'patient penalty period permit personal practice prefer prevent privacy probably procedure proceed ' +
    'professional profit proper prove purpose quality quickly raise rather received recently recommend ' +
    'reduce reference refuse registration regular reject relation relationship release renewal replace ' +
    'represent requirement research resolve respond response responsible retainer safety saving saying ' +
    'search sector secure select selling serious serve settle settlement setup several shared shipping ' +
    'short signed signing signature similar simple single sister situation solution solve sometime ' +
    'source space speaking specific spend spent sponsor sponsorship spouse standard started starting ' +
    'staying submit submitted success successful suitable summary supply suppose talking telling ' +
    'temporary terminate termination testing thinking third thought threat timing title topic tourist ' +
    'trademark trading traffic training transaction translate translation transport treatment trial ' +
    'trouble unable understood union united university unknown unless unpaid useful usually vacation ' +
    'vehicle version victim violation visited visiting visitor voice wanted warning watch website ' +
    'welcome whatever whenever whole willing withdraw witness worker worried worry worse worst worth ' +
    'writing wrote yesterday yourself whatsapp almahy daily weekly yearly annual ' +
    'sheet patent least fixed payer variation freezing consultant adviser clinical quoted compliant ' +
    'licensed blackmail blackmailing custody mission merger audit payroll broker branding brand ' +
    'developer offshore escrow merger strategy article blog data deposit commission succession ' +
    'declaration statement budget budgeting investment invest trading showroom dealer copyright ' +
    'mediation litigation gratuity dismissal fired inheritance alimony guardianship defamation ' +
    'cybercrime refundable valuation bookkeeping forensic auditor auditing audio video photo image ' +
    'fight later short early agent board stock outlet exit clause income revenue bonus wealth minor ' +
    'supplier tender marketing inspection damage defect dismissed translator prison loan children'
  ).split(' ')
);

/** True when `word` may be a misspelling of `target`. */
export function looksMisspelled(word: string, target: string, maxDist: number): boolean {
  if (word === target) return true;
  if (word.length < 5 || target.length < 5 || word[0] !== target[0] || REAL_WORDS.has(word) || knownWords.has(word)) return false;
  // One changed Arabic letter usually makes a different real word.
  if (/[\u0600-\u06FF]/.test(word)) return false;
  return editDistance(word, target) <= maxDist;
}

function fuzzyConcept(t: string, lex: Lexicon): string | undefined {
  if (t.length < 5 || REAL_WORDS.has(t) || knownWords.has(t) || /[\u0600-\u06FF]/.test(t)) return undefined;
  const maxD = t.length >= 8 ? 2 : 1;
  let best: string | undefined;
  let bestD = 99;
  for (const [w, c] of lex.words) {
    if (w.length < 5 || w[0] !== t[0] || Math.abs(w.length - t.length) > maxD) continue;
    const d = editDistance(t, w);
    if (d <= maxD && d < bestD) {
      best = c;
      bestD = d;
    }
  }
  return best;
}

/**
 * Turns text into language-free concepts plus the leftover plain words.
 * Use fuzzy=true for what a client typed (it may contain spelling mistakes),
 * and fuzzy=false for text the firm wrote (taught answers, documents).
 */
export function conceptTokens(text: string, lex: Lexicon, fuzzy: boolean): string[] {
  const norm = normalizeText(text);
  const padded = ' ' + norm.replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ';
  let tokens = splitStem(norm);
  const out: string[] = [];

  for (const p of lex.phrases) {
    if (padded.includes(' ' + p.text + ' ')) {
      out.push(p.concept);
      const left = [...tokens];
      for (const part of p.parts) {
        const i = left.indexOf(part);
        if (i >= 0) left.splice(i, 1);
      }
      tokens = left;
    }
  }

  for (const t of tokens) {
    if (t.length < 2) continue;
    const exact = lex.words.get(t);
    if (exact) {
      out.push(exact);
      continue;
    }
    if (STOP.has(t)) continue;
    const fz = fuzzy ? fuzzyConcept(t, lex) : undefined;
    out.push(fz ?? t);
  }
  return out;
}

/** A readable name for a concept token, for showing "what the assistant understood". */
export function conceptLabel(lex: Lexicon, token: string): string {
  return lex.labels.get(token) ?? token;
}

/* ------------------------------------------------------------------ */
/* Detecting how the client is writing                                 */
/* ------------------------------------------------------------------ */

export type InputStyle =
  | 'english'
  | 'arabic'
  | 'arabic-english'
  | 'arabizi'
  | 'manglish'
  | 'hinglish';

export interface StyleInfo {
  style: InputStyle;
  /** Language the reply is written in. */
  replyLang: 'EN' | 'AR';
  /** Short name for people. */
  label: string;
  /** Instruction for the AI about how to mirror this client. */
  mirror: string;
}

const ARABIC_LETTERS = /[\u0600-\u06FF]/g;
const LATIN_LETTERS = /[A-Za-z]/g;
const ARABIZI_DIGIT = /^(?:[a-z]*[a-z][235679][a-z]*|[235679][a-z]{2,})$/;
const NOT_ARABIZI = /^(?:\d+(?:st|nd|rd|th|am|pm|k|kg)|(?:aed|usd|inr|sar)\d+)$/;

export function detectStyle(message: string): StyleInfo {
  const arabic = (message.match(ARABIC_LETTERS) ?? []).length;
  const latin = (message.match(LATIN_LETTERS) ?? []).length;

  if (arabic > 0 && latin === 0) {
    return {
      style: 'arabic',
      replyLang: 'AR',
      label: 'Arabic',
      mirror: 'The client writes in Arabic. Reply in Arabic.',
    };
  }
  if (arabic > 0) {
    return {
      style: 'arabic-english',
      replyLang: arabic >= latin ? 'AR' : 'EN',
      label: 'Arabic mixed with English words',
      mirror:
        'The client mixes Arabic and English words. Understand both. Reply in the main language they used and keep their English terms (for example "invoice", "documents") as they wrote them.',
    };
  }

  const tokens = message
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  let arabizi = 0;
  let manglish = 0;
  let hinglish = 0;
  for (const t of tokens) {
    if (ARABIZI_MARKERS.has(t)) arabizi++;
    if (MANGLISH_MARKERS.has(t)) manglish++;
    if (HINGLISH_MARKERS.has(t)) hinglish++;
    if (ARABIZI_DIGIT.test(t) && !NOT_ARABIZI.test(t)) arabizi += 2;
  }
  const top = Math.max(arabizi, manglish, hinglish);
  if (top > 0) {
    if (arabizi === top) {
      return {
        style: 'arabizi',
        replyLang: 'AR',
        label: 'Arabic written in English letters (Arabizi)',
        mirror:
          'The client writes Arabic using English letters and numbers (for example 3 for ع, 7 for ح). Understand it as Arabic. Reply in simple Arabic script.',
      };
    }
    if (manglish === top) {
      return {
        style: 'manglish',
        replyLang: 'EN',
        label: 'Manglish (Malayalam in English letters)',
        mirror:
          'The client writes Manglish: Malayalam words in English letters mixed with English. Understand it fully. Reply ONLY in clear, warm, professional English, without any Malayalam words. Never make the client feel their language is a problem.',
      };
    }
    return {
      style: 'hinglish',
      replyLang: 'EN',
      label: 'Hindi / Urdu in English letters',
      mirror:
        'The client writes Hindi or Urdu in English letters mixed with English. Understand it fully. Reply ONLY in clear, warm, professional English, without any Hindi or Urdu words.',
    };
  }

  return {
    style: 'english',
    replyLang: 'EN',
    label: 'English',
    mirror: 'The client writes in English. Reply in English.',
  };
}

/** What the built-in word list covers, for the training screen. */
export const COVERAGE = [
  { label: 'English', example: 'how do I pay my invoice?' },
  { label: 'Arabic', example: 'كيف أدفع الفاتورة؟' },
  { label: 'English words inside Arabic', example: 'ابغى اعرف الـ documents للـ consultation' },
  { label: 'Arabic in English letters (Arabizi)', example: 'kif adfa3 el fatora?' },
  { label: 'Manglish (Malayalam in English letters)', example: 'invoice engane pay cheyyum?' },
  { label: 'Hindi / Urdu in English letters', example: 'invoice kaise pay karna hai?' },
];
