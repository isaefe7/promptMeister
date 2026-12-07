// Copied from SyntaPrompt by scripts/sync-syntaprompt.mjs. Do not edit; change SyntaPrompt and sync.
/**
 * Turkish + English cue lexicon for the rule-based parser.
 * All patterns run on fold()-ed text (lower case, Turkish letters → ASCII), so write them in ASCII.
 */
import type { ConstraintLevel } from '../core/index.js';

export type Target = 'role' | 'goal' | 'context' | 'constraints' | 'output' | 'examples';

/** Section labels such as "Bağlam:", "Rules:", "## Output format". `auto` = classify the content sentence by sentence. */
export const LABELS: Record<Target | 'auto', string[]> = {
  role: ['rol', 'rolun', 'persona', 'kimlik', 'karakter', 'role', 'character', 'identity', 'system', 'sistem'],
  goal: [
    'gorev', 'gorevin', 'hedef', 'amac', 'istek', 'talep', 'talimat', 'talimatlar', 'yapilacak is', 'yapman gereken', 'is tanimi',
    'task', 'goal', 'objective', 'request', 'instruction', 'instructions', 'mission', 'what i want', 'ne istiyorum', 'prompt',
  ],
  context: [
    'baglam', 'arka plan', 'arkaplan', 'bilgi', 'bilgiler', 'veri', 'veriler', 'metin', 'kaynak', 'kaynaklar', 'detaylar',
    'ayrintilar', 'durum', 'senaryo', 'belge', 'icerik', 'ek bilgi', 'girdi metni',
    'context', 'background', 'data', 'text', 'information', 'info', 'details', 'source', 'sources', 'situation', 'scenario',
    'document', 'content', 'input text', 'input data',
    // data nouns: kept as a "Label:" line in the context (see DATA_LABELS)
    'sikayet', 'yorum', 'mesaj', 'e-posta', 'eposta', 'email', 'e-mail', 'mail', 'transcript', 'message', 'review', 'comment',
    'kod', 'code', 'tablo', 'liste', 'notes', 'meeting notes', 'toplanti notlari', 'article', 'makale', 'haber',
  ],
  constraints: [
    'kisit', 'kisitlar', 'kisitlamalar', 'kural', 'kurallar', 'sartlar', 'kosullar', 'gereksinimler', 'dikkat edilecekler',
    'dikkat', 'sinirlar', 'onemli', 'yapma listesi',
    'rules', 'constraints', 'requirements', 'guidelines', 'restrictions', 'limits', 'important', 'dos and donts', "do's and don'ts",
  ],
  output: [
    'cikti', 'cikti formati', 'format', 'bicim', 'yanit formati', 'cevap formati', 'sonuc formati', 'yanit bicimi', 'teslim',
    'output', 'output format', 'response format', 'answer format', 'deliverable', 'deliverables', 'expected output', 'beklenen cikti',
  ],
  examples: ['ornek', 'ornekler', 'example', 'examples', 'sample', 'samples', 'ornek cikti'],
  auto: ['not', 'notlar', 'note', 'ps', 'ek'],
};

/** Context labels that name a piece of data: the label is kept in front of it ("Şikayet:\n…"). */
export const DATA_LABELS = new Set([
  'veri', 'veriler', 'metin', 'belge', 'icerik', 'sikayet', 'yorum', 'mesaj', 'e-posta', 'eposta', 'email', 'e-mail', 'mail',
  'transcript', 'message', 'review', 'comment', 'kod', 'code', 'tablo', 'liste', 'notes', 'meeting notes', 'toplanti notlari',
  'article', 'makale', 'haber', 'data', 'text', 'document', 'input text', 'input data', 'girdi metni', 'kaynak', 'source',
]);

/** Example pair markers ("Girdi: … / Çıktı: …"). Checked before section labels. */
export const EXAMPLE_INPUT = ['girdi', 'input', 'soru', 'question', 'q', 'kullanici', 'user', 'ornek girdi', 'example input'];
export const EXAMPLE_OUTPUT = ['cikti', 'output', 'cevap', 'yanit', 'answer', 'a', 'asistan', 'assistant', 'ornek cikti', 'example output'];

/** "Adım 1: …", "2. adım", "Step 3 -", "## Phase 2". */
export const STEP_HEADER =
  /^\s*(?:#{1,6}\s*)?(?:\*\*|__)?\s*(?:(\d+)\s*[.)]\s*)?(?:adim|asama|step|phase|stage)\s*(\d+)?\s*(?:\*\*|__)?\s*[:.)\-–]?\s*(?:\*\*|__)?\s*(.*)$/;

export const FILLER = [
  /^(?:merhaba|selam|selamlar|iyi gunler|iyi calismalar|gunaydin|hi|hello|hey|hey there|greetings|dear \w+)(?:\s+\w+)?[\s!,.]*$/,
  /^(?:tesekkurler|tesekkur ederim|cok tesekkurler|cok tesekkur ederim|simdiden tesekkurler|simdiden tesekkur ederim|sagol|sag ol|thanks|thank you|thanks in advance|thank you in advance|many thanks|cheers|ty)(?:\s+\w+){0,2}[\s!,.]*$/,
  /^(?:kolay gelsin|iyi aksamlar|hope you(?:'re| are) (?:well|doing well))[\s!,.]*$/,
];
/** Greeting at the start of a sentence that otherwise carries content. */
export const LEADING_FILLER = /^(?:merhaba|selam|hi|hello|hey)(?:\s+(?:there|claude|chatgpt|gpt|gemini))?\s*[,!.]\s*/i;

export interface Cue {
  id: string;
  target: Target;
  weight: number;
  level?: ConstraintLevel;
  test: (folded: string) => boolean;
}

const re = (id: string, target: Target, weight: number, pattern: RegExp, level?: ConstraintLevel): Cue => ({
  id,
  target,
  weight,
  ...(level ? { level } : {}),
  test: (s) => pattern.test(s),
});

const words = (s: string) => s.replace(/[^a-z0-9'\s-]/g, ' ').split(/\s+/).filter(Boolean);

// Turkish request verbs. A word matches when it is stem + an imperative/request suffix only,
// so "yazısı" (noun) or "geliştiriyor" (statement) do not count.
const TR_GOAL_STEMS =
  'yaz|olustur|hazirla|uret|ozetle|cevir|acikla|listele|bul|duzelt|incele|degerlendir|karsilastir|oner|tasarla|planla|gelistir|kodla|' +
  'cevapla|yanitla|siniflandir|cikar|belirle|hesapla|anlat|ver|getir|sun|tamamla|donustur|duzenle|iyilestir|kisalt|genislet|yorumla|' +
  'elestir|sec|sirala|tanimla|cozumle|optimize|tercume|analiz|kontrol|denetle|isaretle|dogrula|arastir|ara|topla|birlestir|ayikla|filtrele|' +
  'etiketle|puanla|sadelestir|gozden gecir|ozetini cikar|yeniden yaz|tasla|onayla|reddet|guncelle|ekle|sil|cikart|degistir|uyarla|' +
  'et|ed|yap|eyle';
const TR_GOAL_SUFFIX = '(?:in|iniz|yin|yiniz|ir|ar|er|ur|abilir|ebilir|sene|mani|meni|masini|mesini|mak|mek|ar misin|er misin)?';
const TR_GOAL_WORD = new RegExp(`^(?:${TR_GOAL_STEMS})${TR_GOAL_SUFFIX}$`);
/** A bare Turkish request-verb stem (folded), e.g. "yaz", "hazirla". Used to turn questions into imperatives. */
export const TR_GOAL_STEM = new RegExp(`^(?:${TR_GOAL_STEMS})$`);
const TR_GOAL_NOUN_VERB = /(?:^| )(?:analiz|kontrol|tercume|tahmin|ozet|degerlendirme|yorum|arastirma|planlama) (?:et|ed|yap|cikar)\S*/;

// Verb endings that look like "-sın" but are not "you are a …" (yazmalısın, yapıyorsun, yazar mısın).
/** "özetlemelisin" -> stem "özetle" is a request verb: the sentence is the task, said with a modal. */
export function trGoalWithModal(folded: string): boolean {
  return words(folded)
    .slice(-3)
    .some((w) => {
      const m = /^(.+?)(?:mali|meli)(?:s[iu]n|s[iu]niz)?$/.exec(w);
      return m !== null && TR_GOAL_WORD.test(m[1]!);
    });
}

const TR_NON_ROLE_ENDING = /(?:mal|mel|bilir|iyor|yor|acak|ecek|mis|mus|dir|tir|ar|er|ir|ur)[iu]?s[iu]n(?:iz)?$|^m[iu]s[iu]n(?:iz)?$/;

export const CUES: Cue[] = [
  // ---------- role ----------
  {
    id: 'tr-role-sin',
    target: 'role',
    weight: 3,
    test: (s) => {
      const w = words(s);
      const last = w[w.length - 1] ?? '';
      return w.length <= 25 && (w[0] === 'sen' || w.includes('bir')) && /s[iu]n(?:iz)?$/.test(last) && !TR_NON_ROLE_ENDING.test(last);
    },
  },
  re('tr-role-act', 'role', 3, /(?:olarak|gibi) (?:davran|hareket et|dusun|cevap ver)|rolune? (?:gir|bur|ustlen)|rolunde|rolunu (?:ustlen|oyna)|kimligine bur/),
  re('en-role-you-are', 'role', 3, /^(?:you are|you're|you will act as|you will be)\s+(?:an?|the)\s/),
  re('en-role-act', 'role', 3, /\b(?:act as|acting as|(?:play|take on|assume) the role of|(?:imagine|pretend) (?:you are|you're|to be))\b/),

  // ---------- goal ----------
  {
    id: 'tr-goal-verb',
    target: 'goal',
    weight: 2,
    test: (s) => words(s).slice(-4).some((w) => TR_GOAL_WORD.test(w)) || TR_GOAL_NOUN_VERB.test(s),
  },
  re('tr-goal-request', 'goal', 2, /(?<![a-z])(?:istiyorum|isterim|ister misin|rica ediyorum|rica etsem|lazim|yardim et|yardim eder misin|yardimci ol|ihtiyacim var|gerekiyor)/),
  re(
    'en-goal-imperative',
    'goal',
    2,
    /^(?:now\s+|then\s+|first\s*,?\s*|next\s*,?\s*|finally\s*,?\s*)?(?:write|create|generate|summari[sz]e|translate|analy[sz]e|explain|list|find|review|fix|draft|design|build|make|give|provide|compare|suggest|recommend|classify|extract|rewrite|edit|improve|plan|prepare|calculate|identify|describe|outline|answer|help|produce|compose|convert|evaluate|assess|check|tell|show|propose|develop|implement|refactor|optimi[sz]e|categori[sz]e|rank|score|respond|reply|proofread|debug|research|brainstorm)\b/,
  ),
  re(
    'en-goal-request',
    'goal',
    2,
    /\b(?:i want you to|i need you to|i'd like you to|i would like you to|can you|could you|would you|will you|your (?:task|job|goal|mission) is|the (?:task|goal) is|help me|(?:i|we) (?:need|want) (?:a|an|some|help|this|it|the|my|our|these|them))\b/,
  ),

  // ---------- constraints ----------
  re('tr-never', 'constraints', 3, /(?<![a-z])(?:asla|hicbir (?:zaman|sekilde|kosulda|surette)|sakin|yasak(?:tir)?)(?![a-z])/, 'MUST'),
  re('tr-must', 'constraints', 2.5, /(?<![a-z])(?:mutlaka|kesinlikle|zorunda|zorunlu|sart(?:tir)?|gerek(?:ir|li|lidir|mektedir)|her zaman|daima|unutma|dikkat et)(?![a-z])/, 'MUST'),
  re('tr-modal-must', 'constraints', 2, /\S(?:mali|meli)(?:s[iu]n|s[iu]niz|dir|yiz)?(?=[\s.!,;]|$)/, 'MUST'),
  re('tr-olsun', 'constraints', 2, /(?<![a-z])(?:olsun|olmasin|olmali|olmamali|olmayacak)(?=[\s.!,;]|$)/, 'MUST'),
  re(
    'tr-limit',
    'constraints',
    2,
    /(?<![a-z])(?:en fazla|en az|en cok|maksimum|minimum|azami|asgari|sadece|yalnizca|tam olarak|asmadan|asmasin|asmamali|gecmeyecek|gecmesin|sinirli kal)/,
    'MUST',
  ),
  // Third-person wish: "İlk satır Konu: ile başlasın", "kısa tutulsun".
  re('tr-jussive', 'constraints', 1.5, /\S{2,}(?<!mi|mi |mu)s[iu]n[.!]?$/, 'MUST'),
  re('tr-neg-imperative', 'constraints', 1.5, /\S{2,}(?:ma|me|mayin|meyin|mayiniz|meyiniz|masin|mesin)[.!]?$/, 'MUST'),
  // Tone or style of language: "samimi bir dil kullan", "resmi bir üslupla yaz".
  re(
    'tr-style',
    'constraints',
    2,
    /(?<![a-z])(?:samimi|resmi|sade|akici|anlasilir|net|teknik|gunluk|profesyonel|nazik|kibar|esprili|ciddi|akademik|basit)\s+(?:ve\s+\S+\s+)?(?:bir\s+)?(?:dil|ton|uslup|anlatim|ifade)\S*\s*(?:kullan|ile|sec|benimse|koru)/,
    'MUST',
  ),
  re('tr-should', 'constraints', 2, /(?<![a-z])(?:tercihen|mumkunse|mumkun oldugunca|olabildigince|ozen goster|kacin|ideal olarak|\S+m[ae]ye calis)/, 'SHOULD'),
  re('tr-may', 'constraints', 2, /(?<![a-z])(?:istersen|istege bagli|gerekirse|uygunsa|serbestsin|\S+(?:abilir|ebilir)s[iu]n(?:iz)?(?=[\s.!,;]|$))/, 'MAY'),
  re(
    'num-unit',
    'constraints',
    2,
    /\d+\s*(?:-\s*\d+\s*)?(?:kelime|sozcuk|karakter|cumle|paragraf|madde|satir|sayfa|words?|characters?|chars?|sentences?|paragraphs?|bullets?|bullet points?|lines?|pages?|tokens?|items?)(?![a-z])/,
    'MUST',
  ),
  re('en-never', 'constraints', 2.5, /\b(?:never|do not|don't|must not|must never|under no circumstances|avoid at all costs|not allowed)\b/, 'MUST'),
  re('en-must', 'constraints', 2, /\b(?:must|always|required|mandatory|strictly|make sure|ensure)\b/, 'MUST'),
  re('en-limit', 'constraints', 2, /\b(?:only|at most|at least|no more than|no less than|maximum|minimum|limit(?:ed)? to|fewer than|keep it (?:short|brief|concise|under))\b/, 'MUST'),
  re('en-should', 'constraints', 1.5, /\b(?:should|preferably|ideally|if possible|where possible|try to|avoid)\b/, 'SHOULD'),
  re('en-may', 'constraints', 1.5, /\b(?:optionally|feel free to|you may|you can|if needed|if necessary)\b/, 'MAY'),

  // ---------- output ----------
  re('fmt-explicit', 'output', 2, /(?<![a-z])(?:json|yaml|xml|csv|tsv|markdown|html|tablo|table)(?![a-z])/),
  re(
    'tr-output',
    'output',
    2,
    /(?<![a-z])(?:formatinda|formatta|biciminde|bicimde|halinde|seklinde|olarak (?:ver|dondur|yaz|sun|cikar)|madde isareti|numarali liste|basliklar|basliklarla|basliklar altinda|ciktiyi|ciktin|ciktisi|yanitini|yanitin|cevabini|cevabin|dondur)/,
  ),
  re(
    'en-output',
    'output',
    2,
    /\b(?:format(?:ted)? (?:as|in|like)|output|return (?:the|a|an|only|it|your|them)|respond (?:in|with|using)|reply (?:in|with)|answer (?:in|with)|bullet(?:ed)? (?:points?|list)|numbered list|use headings|structure (?:the|your))\b/,
  ),
];

/** Constraint at the very start of an English sentence: removed from the text and turned into a level. */
export const EN_LEADING_LEVEL: { pattern: RegExp; level: ConstraintLevel }[] = [
  { pattern: /^(?:you\s+)?(?:must not|must never|should never|shall not|may not|cannot|can't|do not|don't|never|under no circumstances(?: should you)?)\s+/i, level: 'MUST NOT' },
  { pattern: /^(?:you\s+)?(?:should not|shouldn't|try not to)\s+/i, level: 'SHOULD NOT' },
  { pattern: /^(?:you\s+)?(?:must|have to|need to|always|make sure(?: to| that| you)?|ensure(?: that)?|be sure to)\s+/i, level: 'MUST' },
  { pattern: /^(?:you\s+)?(?:should|try to|ideally,?|preferably,?)\s+/i, level: 'SHOULD' },
  { pattern: /^(?:you\s+)?(?:may|can|feel free to|optionally,?)\s+/i, level: 'MAY' },
];

/** Constraint words that may start a trailing clause worth splitting off ("…, en fazla 100 kelime"). */
export const CLAUSE_SPLIT =
  /^(?:en fazla|en az|maksimum|minimum|asla|kesinlikle|sakin|mutlaka|sadece|yalnizca|but never|never|do not|don't|at most|at least|no more than|only|keep it|and keep|ve (?:en fazla|asla|sadece))(?![a-z])|^\d+\s*(?:kelime|sozcuk|karakter|cumle|paragraf|madde|words?|characters?|sentences?|paragraphs?)/;

export const FORMAT_WORDS: { pattern: RegExp; format: 'json' | 'yaml' | 'csv' | 'xml' | 'markdown' }[] = [
  { pattern: /(?<![a-z])json(?![a-z])/, format: 'json' },
  { pattern: /(?<![a-z])yaml(?![a-z])/, format: 'yaml' },
  { pattern: /(?<![a-z])csv(?![a-z])/, format: 'csv' },
  { pattern: /(?<![a-z])xml(?![a-z])/, format: 'xml' },
  { pattern: /(?<![a-z])(?:markdown|tablo|table)(?![a-z])/, format: 'markdown' },
];

/** Words that, in a line ending with ":", announce a list of a given kind ("Şu kurallara uy:"). */
export const INTRO_HINTS: { target: Target; pattern: RegExp }[] = [
  { target: 'constraints', pattern: /(?<![a-z])(?:kural|kisit|sart|kosul|gereksinim|dikkat|rule|constraint|requirement|guideline|restriction|must)/ },
  { target: 'output', pattern: /(?<![a-z])(?:format|cikti|bicim|output|structure|yapi)/ },
  { target: 'examples', pattern: /(?<![a-z])(?:ornek|example|sample)/ },
];

export const STEP_CONTEXT_LABEL = { tr: 'Önceki adımın çıktısı:', en: 'Output of the previous step:' } as const;
export const FALLBACK_GOAL = { tr: 'Bağlamdaki isteği yerine getir.', en: 'Complete the request described in the context.' } as const;
