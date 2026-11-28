/**
 * Multilingual Anti-Toxic & Strict Anti-Link Comment Moderation Engine
 * Shared by both the client UI (instant feedback) and the Express backend (authoritative enforcement).
 *
 * Detects:
 * - Any URL, domain, IP address, email, shortener, or obfuscated/defanged link ([dot], (dot), titik, spaced dots)
 * - Multilingual profanity, slurs, insults, and toxic abuse across Indonesian, Javanese/Sundanese/Malay,
 *   English, Spanish, Portuguese, French, German, Russian, Japanese, Korean, Chinese, Arabic, Hindi,
 *   Tagalog, Vietnamese, Thai, Turkish, Italian, Dutch, and Polish
 * - Evasion tactics: leetspeak/number substitution (e.g. 4nj1ng, t0101, g0b10k, k0nt01, 5h1t, b4b1),
 *   Unicode homoglyphs (Cyrillic/Greek lookalikes), combining diacritics, zero-width characters,
 *   symbol masking (f*ck, k*nt*l), repeated characters (anjjjiiing), and spaced-out letters (a n j i n g)
 */

export interface ModerationResult {
  allowed: boolean;
  reason?: 'link' | 'toxic';
  field?: 'authorName' | 'authorRole' | 'content';
  messageId?: string;
  messageEn?: string;
}

const ZERO_WIDTH_REGEX = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD\u034F\u180E]/g;

// Cyrillic, Greek, and common visual homoglyphs mapped to Latin ASCII
const HOMOGLYPH_MAP: Record<string, string> = {
  '\u0430': 'a', // Cyrillic а
  '\u0435': 'e', // Cyrillic е
  '\u0451': 'e', // Cyrillic ё
  '\u043E': 'o', // Cyrillic о
  '\u0440': 'p', // Cyrillic р
  '\u0441': 'c', // Cyrillic с
  '\u0445': 'x', // Cyrillic х
  '\u0443': 'y', // Cyrillic у
  '\u0456': 'i', // Cyrillic і
  '\u0457': 'i', // Cyrillic ї
  '\u0458': 'j', // Cyrillic ј
  '\u043A': 'k', // Cyrillic к
  '\u0442': 't', // Cyrillic т
  '\u043C': 'm', // Cyrillic м
  '\u043D': 'h', // Cyrillic н
  '\u0432': 'b', // Cyrillic в
  '\u0455': 's', // Cyrillic ѕ
  '\u04CF': 'l', // Cyrillic ӏ
  '\u0501': 'd', // Cyrillic ԁ
  '\u03B1': 'a', // Greek α
  '\u03B2': 'b', // Greek β
  '\u03B5': 'e', // Greek ε
  '\u03B7': 'n', // Greek η
  '\u03B9': 'i', // Greek ι
  '\u03BA': 'k', // Greek κ
  '\u03BC': 'u', // Greek μ
  '\u03BD': 'v', // Greek ν
  '\u03BF': 'o', // Greek ο
  '\u03C1': 'p', // Greek ρ
  '\u03C4': 't', // Greek τ
  '\u03C5': 'u', // Greek υ
  '\u03C7': 'x', // Greek χ
  '\u03C9': 'w', // Greek ω
  '\u00DF': 'ss', // German ß
  '\u00F8': 'o',
  '\u0142': 'l',
  '\u0131': 'i',
};

const COMMON_TLDS =
  'com|net|org|io|id|co|my|me|gg|ly|to|tv|cc|ai|app|dev|xyz|info|biz|site|online|store|shop|tech|pro|vip|top|club|live|fun|page|link|click|space|world|cloud|digital|agency|studio|design|blog|news|media|edu|gov|mil|ac|go|sch|or|web|uk|us|de|jp|fr|es|it|nl|ru|cn|kr|tw|hk|sg|au|ca|br|in|ph|vn|th|tr|pl|se|ch|eu|asia|mobi|name|sh|so|fm|am|im|cx|gl|be|gd|st|vc|la|pe|cl|mx|ar|za|nz|ie|at|dk|no|fi|cz|pt|gr|ro|hu|ua|kz|pk|bd|lk|np|mm|kh|ee|gy|is|re|yt|rs|sk|si|hr|bg|lt|lv|lu|li|ms|pw|tk|ml|ga|cf|gq|icu|cfd|sbs|lol|wtf|xxx|porn|sex|adult|bet|casino';

const LINK_PATTERNS: RegExp[] = [
  // Explicit or obfuscated protocols (http, https, hxxp, ftp, mailto, javascript, data, whatsapp, tg, etc.)
  /\b(?:h\s*t\s*t\s*p\s*s?|h\s*x\s*x\s*p\s*s?|f\s*t\s*p\s*s?|ws|wss|mailto|tel|javascript|vbscript|data|file|tg|whatsapp|discord)\s*:\s*(?:\/{1,2})?/i,
  // www prefix (including spaced or bracketed dot)
  /\b(?:w\s*w\s*w|ww\d)\s*(?:\.|\[dot\]|\(dot\)|\{dot\}|\[\.\]|\(\.\)|\bdot\b|\btitik\b)\s*[a-z0-9-]{2,}/i,
  // Markdown link syntax [label](target)
  /\[[^\]]{1,120}\]\(\s*[^)\s]{2,}\s*\)/i,
  // HTML anchor tags
  /<\s*a\b[^>]*href\s*=/i,
  // IPv4 addresses (with optional port or path)
  /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?::\d{1,5})?(?:\/[^\s]*)?\b/,
  // Email addresses (contain domain links)
  /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i,
  // Standard domains & shorteners (example.com, bit.ly/abc, t.me/user, wa.me/62..., jayss.id)
  new RegExp(
    `(?:^|[^\\w@])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+(?:${COMMON_TLDS})(?=$|[^\\w-])`,
    'i'
  ),
  // Defanged / obfuscated domains: example [dot] com, example(dot)id, example . com, example dot com, example titik id
  new RegExp(
    `(?:^|[^\\w])([a-z0-9][a-z0-9-]{1,40})\\s*(?:\\[\\s*(?:dot|titik|\\.)\\s*\\]|\\(\\s*(?:dot|titik|\\.)\\s*\\)|\\{\\s*(?:dot|titik|\\.)\\s*\\}|\\s+\\.\\s+|\\s+(?:dot|titik)\\s+)\\s*(?:${COMMON_TLDS})(?=$|[^\\w-])`,
    'i'
  ),
  // Direct social/shortener slash patterns even with spaces around dot
  /\b(?:bit|tiny|tinyurl|linktr|discord|youtu|wa|t|s|rb|cutt|rebrand|shorturl)\s*(?:\.|dot|titik|\[\.\]|\(\.\))\s*(?:ly|me|id|ee|gg|be|com|at|gy|cc|to)\s*\//i,
];

/**
 * Native-script profanity / slurs (Cyrillic, Japanese, Korean, Chinese, Arabic, Thai, Hindi Devanagari)
 */
const NATIVE_SCRIPT_SLURS: string[] = [
  // Russian / Ukrainian / Slavic
  'блять', 'блядь', 'блят', 'сука', 'сучка', 'хуй', 'хуя', 'хуе', 'пизд', 'ебат', 'ебан', 'еблан',
  'ёбан', 'пидор', 'пидар', 'мудак', 'мудил', 'гандон', 'шлюх', 'залуп', 'долбоеб', 'долбоёб',
  'уебок', 'уёбок', 'нахуй', 'похуй', 'охуе',
  // Japanese
  'くそ', 'クソ', 'くそったれ', 'クソッタレ', 'くそやろう', 'ばかやろう', 'バカヤロウ', '馬鹿野郎',
  '死ね', 'しね', 'シネ', 'くたばれ', 'クタバレ', 'ちんこ', 'チンコ', 'まんこ', 'マンコ',
  'ざけんな', 'ふざけるな', 'ぶっ殺す', '殺すぞ', 'きちがい', 'キチガイ',
  // Korean
  '씨발', '시발', '씨빨', '시빨', '씨바', '시바', 'ㅅㅂ', 'ㅆㅂ', '병신', '빙신', 'ㅂㅅ',
  '개새끼', '새끼', '지랄', 'ㅈㄹ', '미친놈', '미친년', '좆', '보지', '자지', '꺼져',
  '닥쳐', '썅', '느금마', '니애미', '창녀', '걸레년',
  // Chinese
  '操你妈', '操你', '草泥马', '肏', '傻逼', '煞笔', '傻屄', '他妈的', '妈的', '去死', '滚蛋',
  '贱人', '婊子', '狗娘养', '王八蛋', '混蛋', '鸡巴', '屄', '死全家', '脑残',
  // Arabic
  'كس امك', 'كسمك', 'شرموط', 'عاهرة', 'عاهره', 'ابن الكلب', 'يا كلب', 'يلعن', 'زبي',
  'قحبة', 'قحبه', 'منيوك', 'متناك', 'عرص', 'خول',
  // Thai
  'เหี้ย', 'เชี่ย', 'สัส', 'ควย', 'เย็ด', 'อีดอก', 'ระยำ', 'สถุล',
  // Hindi Devanagari
  'मादरचोद', 'बहनचोद', 'चूतिया', 'हरामी', 'भोसड़ी', 'गांडू', 'रंडी', 'लौड़ा',
];

/**
 * Exact whole-word toxic terms (matched after homoglyph + leetspeak/number normalization)
 */
const EXACT_WORD_SLURS = new Set<string>([
  // Indonesian, Javanese, Sundanese, Malay & regional slang
  'anjing', 'anjink', 'anjg', 'njing', 'ajg', 'anjrit', 'anjrot', 'babi', 'bangsat', 'bgst',
  'bajingan', 'brengsek', 'kampret', 'kontol', 'kntl', 'kontl', 'memek', 'mmk', 'pepek',
  'puki', 'pukimak', 'pantek', 'panteq', 'ngentot', 'entot', 'ngewe', 'ngocok', 'jancok',
  'jancuk', 'dancok', 'dancuk', 'cok', 'cuk', 'asu', 'asw', 'goblok', 'goblog', 'gblk',
  'tolol', 'tll', 'bego', 'bodoh', 'idiot', 'dungu', 'bloon', 'bacot', 'bcot', 'bacod',
  'tai', 'taik', 'taek', 'lonte', 'pelacur', 'jablay', 'sundal', 'jalang', 'bencong',
  'banci', 'jembut', 'jmbt', 'titit', 'tetek', 'toket', 'colmek', 'coli', 'onani',
  'bokep', 'porno', 'sange', 'sangean', 'keparat', 'setan', 'iblis', 'laknat', 'monyet',
  'kunyuk', 'bedebah', 'sialan', 'pecundang', 'sampah', 'matamu', 'ndasmu', 'raimu',
  'kimak', 'lancau', 'celaka', 'bangke', 'mampus', 'modar', 'cibai', 'chibai', 'kanina',
  'knnbccb', 'pecun', 'perek', 'bispak', 'kafir', 'penjilat', 'munafik', 'otakudang',
  'gila', 'sinting', 'sarap', 'edan', 'pekok', 'koplak', 'gembel', 'kere', 'norak',
  'bacotin', 'anjingg', 'goblo', 'tololl', 'kontoll', 'bangsatt', 'ngentod', 'entod',
  'jancox', 'jancux', 'pukima', 'pantex', 'memeq', 'pepeq', 'tempik', 'itil', 'turuk',
  'ngewek', 'ngaceng', 'ewe', 'ewean', 'silit', 'bool', 'bokong', 'peju', 'sperma',
  // English
  'fuck', 'fuk', 'fck', 'fvck', 'fack', 'fock', 'phuck', 'fucker', 'fucking', 'fucked',
  'fuckin', 'motherfucker', 'mofo', 'mf', 'shit', 'shite', 'shitty', 'bullshit', 'dipshit',
  'horseshit', 'apeshit', 'batshit', 'dogshit', 'shithead', 'shithole', 'bitch', 'bitches',
  'bitchy', 'bastard', 'asshole', 'arsehole', 'ass', 'arse', 'dumbass', 'jackass', 'smartass',
  'fatass', 'dick', 'dickhead', 'cock', 'cocksucker', 'cunt', 'pussy', 'whore', 'slut',
  'skank', 'hoe', 'faggot', 'fag', 'faggy', 'nigger', 'nigga', 'niggaz', 'retard', 'retarded',
  'moron', 'imbecile', 'douche', 'douchebag', 'wanker', 'twat', 'prick', 'bellend', 'tosser',
  'crap', 'stfu', 'gtfo', 'kys', 'wtf', 'porn', 'pornhub', 'blowjob', 'handjob', 'jizz',
  'cum', 'cumshot', 'scumbag', 'scum', 'trash', 'loser', 'sucker', 'tit', 'tits', 'boobs',
  'dildo', 'vibrator', 'rapist', 'rape', 'nazi', 'hitler', 'kill', 'suicide', 'fuckoff',
  'fuckyou', 'fuckerz', 'biatch', 'beyotch', 'shiz', 'a55',
  // Spanish & Portuguese
  'puta', 'puto', 'putita', 'pendejo', 'pendeja', 'cabron', 'cabrona', 'mierda', 'chinga',
  'chingada', 'chingado', 'verga', 'culero', 'maricon', 'marica', 'joder', 'gilipollas',
  'cojones', 'boludo', 'pelotudo', 'concha', 'caralho', 'porra', 'fdp', 'desgracado',
  'babaca', 'arrombado', 'cuzao', 'buceta', 'foda', 'fodase', 'viado', 'otario',
  // French
  'putain', 'merde', 'salope', 'connard', 'connasse', 'encule', 'batard', 'nique', 'ntm',
  'bordel', 'fdp', 'pute', 'couille', 'branleur', 'petasse', 'enfoire',
  // German
  'scheisse', 'scheiss', 'arschloch', 'arsch', 'hurensohn', 'hure', 'fotze', 'wichser',
  'schlampe', 'missgeburt', 'verpiss', 'fick', 'ficken', 'ficker', 'spast', 'spasti',
  'vollidiot', 'trottel', 'drecksau', 'miststueck',
  // Russian romanized
  'blyat', 'blyad', 'suka', 'cyka', 'nahui', 'nahuy', 'pizdec', 'pizda', 'ebat', 'eblan',
  'pidor', 'pidoras', 'mudak', 'gandon', 'shlyuha', 'hui', 'huy', 'khuy',
  // Japanese romanized
  'kuso', 'kusoyaro', 'bakayaro', 'kutabare', 'chinko', 'manko', 'yariman', 'kichigai',
  // Korean romanized
  'ssibal', 'shibal', 'sibal', 'byeongsin', 'byungsin', 'gaesaekki', 'saekki', 'jiral',
  'jot', 'ssang', 'michinnom',
  // Chinese pinyin
  'cnm', 'nmsl', 'shabi', 'caonima', 'tamade', 'niama', 'qusi', 'gundan', 'jianren',
  'wangbadan', 'hundan', 'jiba',
  // Arabic romanized
  'sharmouta', 'sharmuta', 'kosomak', 'kussomak', 'khara', 'kahba', 'qahba', 'manyouk',
  'ibnalkalb',
  // Hindi / Urdu romanized
  'madarchod', 'bhenchod', 'behenchod', 'chutiya', 'chutia', 'harami', 'bhosdike', 'bhosdi',
  'gandu', 'randi', 'kamina', 'kamine', 'lauda', 'loda', 'bakchod', 'mc', 'bc',
  // Tagalog / Filipino
  'putangina', 'tangina', 'gago', 'gaga', 'bobo', 'tanga', 'ulol', 'tarantado', 'pakyu',
  'kupal', 'hayop', 'hinayupak', 'punyeta', 'leche', 'lintik', 'pokpok', 'bastos',
  // Vietnamese
  'duma', 'ditme', 'dmm', 'vcl', 'vl', 'concac', 'cac', 'lon', 'chochet', 'matday',
  // Turkish
  'orospu', 'siktir', 'sikim', 'amk', 'amcik', 'pic', 'yarrak', 'gotveren', 'ibne', 'kahpe',
  // Polish
  'kurwa', 'chuj', 'pierdol', 'jebac', 'skurwysyn', 'cipa', 'dupek', 'szmata',
  // Italian
  'vaffanculo', 'stronzo', 'stronza', 'cazzo', 'puttana', 'merda', 'coglione', 'figlio',
  'troia', 'bastardo',
  // Dutch
  'klootzak', 'kanker', 'tering', 'tyfus', 'hoer', 'lul', 'kut', 'flikker', 'eikel',
]);

// Remove ultra-short 2-letter tokens from exact list that could collide with normal words ('mc', 'bc', 'vl', 'mf')
EXACT_WORD_SLURS.delete('mc');
EXACT_WORD_SLURS.delete('bc');
EXACT_WORD_SLURS.delete('vl');
EXACT_WORD_SLURS.delete('figlio');
EXACT_WORD_SLURS.delete('kill');
EXACT_WORD_SLURS.delete('trash');
EXACT_WORD_SLURS.delete('loser');
EXACT_WORD_SLURS.delete('tit');
EXACT_WORD_SLURS.delete('pic');
EXACT_WORD_SLURS.delete('lon');
EXACT_WORD_SLURS.delete('ass'); // Handled explicitly so leetspeak/exact 'ass' checks safely without hurting normal text? Wait: keep 'ass' in exact only if not colliding; 'ass' is safe as exact word!
EXACT_WORD_SLURS.add('ass');

/**
 * Unmistakable high-specificity stems that are toxic even when glued to another word
 * (e.g. "dasargoblok", "anjinglu", "kontolmu", "fuckyou", "bangsatkau", "motherfucker")
 */
const SUBSTRING_SLURS: string[] = [
  'anjing', 'anjink', 'kontol', 'memek', 'pepek', 'pukimak', 'pantek', 'panteq', 'ngentot',
  'ngentod', 'jancok', 'jancuk', 'dancok', 'goblok', 'goblog', 'tolol', 'bangsat', 'bajingan',
  'brengsek', 'kampret', 'keparat', 'pelacur', 'jembut', 'colmek', 'lonte', 'bokep', 'chibai',
  'fuck', 'fvck', 'phuck', 'fack', 'fock', 'bitch', 'biatch', 'nigger', 'nigga', 'faggot',
  'asshole', 'arsehole', 'dickhead', 'cocksucker', 'dumbass', 'jackass', 'dipshit', 'bullshit',
  'horseshit', 'apeshit', 'batshit', 'dogshit', 'shithead', 'shithole', 'douchebag', 'scumbag',
  'blowjob', 'handjob', 'cumshot', 'motherf', 'putangina', 'tangina', 'tarantado', 'madarchod',
  'bhenchod', 'behenchod', 'chutiya', 'bhosdike', 'vaffanculo', 'stronzo', 'hurensohn',
  'arschloch', 'scheisse', 'wichser', 'schlampe', 'pendejo', 'cabron', 'chingada', 'caralho',
  'arrombado', 'connard', 'connasse', 'salope', 'encule', 'blyat', 'pizdec', 'pidoras',
  'shibal', 'ssibal', 'gaesaekki', 'byeongsin', 'caonima', 'sharmouta', 'kosomak', 'orospu',
  'siktir', 'yarrak', 'kurwa', 'pierdol', 'skurwysyn', 'klootzak', 'wanker', 'whore', 'pussy',
  'cunt', 'retard', 'pornhub',
];

const MULTI_WORD_PHRASES: string[] = [
  'kill yourself',
  'go die',
  'son of a bitch',
  'piece of shit',
  'shut the fuck',
  'fuck you',
  'fuck off',
  'suck my dick',
  'eat shit',
  'filho da puta',
  'va te faire',
  'nique ta mere',
  'idi nahui',
  'du ma',
  'dit me',
  'con cac',
  'putang ina',
  'anak haram',
  'anak anjing',
  'muka anjing',
  'dasar bodoh',
  'dasar tolol',
  'dasar goblok',
  'dasar bego',
  'dasar babi',
  'dasar anjing',
  'otak udang',
  'gak punya otak',
  'ga punya otak',
  'tidak punya otak',
  'bego lu',
  'tolol lu',
  'goblok lu',
  'anjing lu',
  'babi lu',
  'bacot lu',
  'mati aja',
  'mampus lu',
];

// Explicit symbol-censored word patterns (e.g., f*ck, sh*t, k*nt*l, a*j*ng, b*ngs*t, g*bl*k, t*l*l)
const CENSORED_SYMBOL_PATTERNS: RegExp[] = [
  /\bf[*#@!_\-.]+[cu][*#@!_\-.]*k\b/i,
  /\bf[*#@!_\-.]+k\b/i,
  /\bs[*#@!_\-.]*h[*#@!_\-.]+t\b/i,
  /\bb[*#@!_\-.]+t[*#@!_\-.]*c[*#@!_\-.]*h\b/i,
  /\bk[*#@!_\-.]+n[*#@!_\-.]*t[*#@!_\-.]+l\b/i,
  /\ba[*#@!_\-.]*n[*#@!_\-.]*j[*#@!_\-.]+n[*#@!_\-.]*g\b/i,
  /\bb[*#@!_\-.]+n[*#@!_\-.]*g[*#@!_\-.]*s[*#@!_\-.]+t\b/i,
  /\bg[*#@!_\-.]+b[*#@!_\-.]*l[*#@!_\-.]+k\b/i,
  /\bt[*#@!_\-.]+l[*#@!_\-.]+l\b/i,
  /\bm[*#@!_\-.]+m[*#@!_\-.]+k\b/i,
  /\bp[*#@!_\-.]+p[*#@!_\-.]+k\b/i,
  /\bn[*#@!_\-.]*g[*#@!_\-.]+n[*#@!_\-.]*t[*#@!_\-.]+t\b/i,
  /\bj[*#@!_\-.]+n[*#@!_\-.]*c[*#@!_\-.]+[ko]\b/i,
  /\bb[*#@!_\-.]+b[*#@!_\-.]+i\b/i,
  /\bl[*#@!_\-.]+n[*#@!_\-.]*t[*#@!_\-.]+e\b/i,
  /\bc[*#@!_\-.]+n[*#@!_\-.]*t\b/i,
  /\bd[*#@!_\-.]+c[*#@!_\-.]*k\b/i,
  /\bp[*#@!_\-.]+s[*#@!_\-.]*s[*#@!_\-.]*y\b/i,
];

function stripZeroWidth(input: string): string {
  return input.replace(ZERO_WIDTH_REGEX, '');
}

function mapHomoglyphsAndDiacritics(input: string): string {
  let out = input.normalize('NFKC');
  let mapped = '';
  for (const ch of out) {
    const lower = ch.toLowerCase();
    mapped += HOMOGLYPH_MAP[lower] ?? lower;
  }
  return mapped.normalize('NFKD').replace(/[\u0300-\u036F]/g, '');
}

/**
 * Decodes leetspeak / number-for-letter substitutions with configurable mapping for '1' and '|'
 * ('i' catches 4nj1ng/b1tch/5h1t; 'l' catches t0101/g0b10k/k0nt01/10nt3)
 */
function decodeLeetspeak(input: string, oneAs: 'i' | 'l'): string {
  return input
    .replace(/\|<|</g, (m) => (m === '|<' ? 'k' : 'c'))
    .replace(/vv/g, 'w')
    .replace(/ph/g, 'f')
    .replace(/[0]/g, 'o')
    .replace(/[1|]/g, oneAs)
    .replace(/[!]/g, 'i')
    .replace(/[2]/g, 'z')
    .replace(/[3€£]/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/[69]/g, 'g')
    .replace(/[7+]/g, 't')
    .replace(/[8]/g, 'b')
    .replace(/[(\[{¢]/g, 'c')
    .replace(/[¥]/g, 'y');
}

function collapseRuns(word: string, maxRepeat: number): string {
  if (maxRepeat === 1) {
    return word.replace(/(.)\1+/g, '$1');
  }
  return word.replace(/(.)\1{2,}/g, '$1$1');
}

// Precompute collapsed-to-1 lookup sets for elongated spam like "anjjjjiiinggg" or "t000l000l"
const COLLAPSED_EXACT_SLURS = new Set<string>(
  Array.from(EXACT_WORD_SLURS)
    .filter((w) => w.length >= 4)
    .map((w) => collapseRuns(w, 1))
);

const COLLAPSED_SUBSTRING_SLURS: string[] = Array.from(
  new Set(SUBSTRING_SLURS.filter((w) => w.length >= 5).map((w) => collapseRuns(w, 1)))
);

// Explicit all-digit leetspeak slurs (e.g., 8481 = babi, 70101 = tolol, 450? excluded because normal number)
const ALL_DIGIT_SLURS = new Set<string>(['8481', '70101', '608106', '4511']);

/**
 * Joins sequences of single spaced-out characters like "a n j i n g" or "4 n j 1 n g" or "f u c k"
 * into merged candidate words, without merging normal multi-letter words.
 */
function extractSpacedOutCandidates(text: string): string[] {
  const rawTokens = text
    .split(/[\s,;:!?()[\]{}"'`]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const candidates: string[] = [];
  let run: string[] = [];

  for (const tok of rawTokens) {
    if (tok.length === 1 && /[a-z0-9@$!*+|]/.test(tok)) {
      run.push(tok);
    } else {
      if (run.length >= 3) {
        candidates.push(run.join(''));
      }
      run = [];
    }
  }
  if (run.length >= 3) {
    candidates.push(run.join(''));
  }

  return candidates;
}

function checkTokenAgainstDictionary(rawToken: string): boolean {
  if (!rawToken) return false;

  // Strip internal obfuscation separators like b.a.b.i, k-o-n-t-o-l, f_u_c_k
  const stripped = rawToken.replace(/[._\-/\\~*'^`]+/g, '');
  if (stripped.length < 2) return false;

  // Purely numeric tokens: only block explicit known all-digit slurs (never block 2026, 180, 350, 16, etc.)
  if (/^\d+$/.test(stripped)) {
    return ALL_DIGIT_SLURS.has(stripped);
  }

  // Skip standard unit tokens like 180ms, 16px, 350ms, 60fps, 100k, 2026s
  if (/^\d+(?:px|ms|fps|em|rem|vh|vw|kg|km|gb|mb|kb|tb|hz|khz|mhz|ghz|k|m|b|s|h|d|st|nd|rd|th)$/i.test(stripped)) {
    return false;
  }

  const variants = new Set<string>();
  const vI = decodeLeetspeak(stripped, 'i').replace(/[^a-z]/g, '');
  const vL = decodeLeetspeak(stripped, 'l').replace(/[^a-z]/g, '');

  if (vI) variants.add(vI);
  if (vL) variants.add(vL);

  // Also test mixed '1' interpretations for words that contain multiple '1's (rare, e.g., g0b10k vs 4nj1ng)
  if (stripped.includes('1') && stripped.indexOf('1') !== stripped.lastIndexOf('1')) {
    const firstI = stripped.replace('1', 'i');
    variants.add(decodeLeetspeak(firstI, 'l').replace(/[^a-z]/g, ''));
    const firstL = stripped.replace('1', 'l');
    variants.add(decodeLeetspeak(firstL, 'i').replace(/[^a-z]/g, ''));
  }

  for (const variant of variants) {
    if (!variant || variant.length < 2) continue;

    // 1. Exact word match
    if (EXACT_WORD_SLURS.has(variant)) return true;

    // 2. Repeated-letter collapsed match (e.g., "anjjjjiiinggg" -> "anjing", "fuuuuccck" -> "fuck")
    const collapsed2 = collapseRuns(variant, 2);
    if (EXACT_WORD_SLURS.has(collapsed2)) return true;

    const collapsed1 = collapseRuns(variant, 1);
    if (collapsed1.length >= 4 && COLLAPSED_EXACT_SLURS.has(collapsed1)) return true;

    // 3. Unmistakable substring stems (e.g., "dasargoblok", "anjinglu", "kontolmu", "fuckyou")
    if (variant.length >= 4) {
      for (const stem of SUBSTRING_SLURS) {
        if (variant.includes(stem) || collapsed2.includes(stem)) {
          return true;
        }
      }
      if (collapsed1.length >= 5) {
        for (const stem of COLLAPSED_SUBSTRING_SLURS) {
          if (collapsed1.includes(stem)) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

/**
 * Returns true if text contains any URL, bare domain, IP, email, or obfuscated link.
 */
export function containsLink(text: string): boolean {
  if (!text || !text.trim()) return false;
  const cleaned = stripZeroWidth(text).normalize('NFKC');
  return LINK_PATTERNS.some((pattern) => pattern.test(cleaned));
}

/**
 * Returns true if text contains multilingual profanity, slurs, insults, or leetspeak/obfuscated toxic words.
 */
export function containsToxicLanguage(text: string): boolean {
  if (!text || !text.trim()) return false;

  const noZeroWidth = stripZeroWidth(text);
  const nativeLower = noZeroWidth.normalize('NFC').toLowerCase();

  // 1. Check native non-Latin scripts directly (Russian, Japanese, Korean, Chinese, Arabic, Thai, Hindi)
  for (const slur of NATIVE_SCRIPT_SLURS) {
    if (nativeLower.includes(slur)) return true;
  }

  // 2. Normalize homoglyphs & diacritics for Latin / leetspeak analysis
  const latinBase = mapHomoglyphsAndDiacritics(noZeroWidth);

  // 3. Check explicit asterisk/symbol-censored patterns (f*ck, k*nt*l, a*j*ng, etc.)
  for (const rx of CENSORED_SYMBOL_PATTERNS) {
    if (rx.test(latinBase)) return true;
  }

  // 4. Check multi-word toxic phrases on both leetspeak variants
  const normalizedPhraseI = decodeLeetspeak(latinBase, 'i')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const normalizedPhraseL = decodeLeetspeak(latinBase, 'l')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  for (const phrase of MULTI_WORD_PHRASES) {
    const phraseRx = new RegExp(`(?:^|\\s)${phrase.replace(/\s+/g, '\\s+')}(?:$|\\s)`);
    if (phraseRx.test(normalizedPhraseI) || phraseRx.test(normalizedPhraseL)) {
      return true;
    }
  }

  // 5. Token-level inspection (catches standard words, number-for-letter substitutions, dot/dash obfuscation)
  const tokens = latinBase
    .split(/[\s,;:!?()[\]{}"'<>]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  for (const token of tokens) {
    if (checkTokenAgainstDictionary(token)) return true;
  }

  // 6. Spaced-out letter evasion (e.g., "a n j i n g", "4 n j 1 n g", "f u c k", "k o n t o l")
  const spacedCandidates = extractSpacedOutCandidates(latinBase);
  for (const candidate of spacedCandidates) {
    if (checkTokenAgainstDictionary(candidate)) return true;
  }

  return false;
}

/**
 * Validates all comment input fields (name, role, and message body) against anti-link and anti-toxic rules.
 */
export function moderateCommentFields(fields: {
  authorName: string;
  authorRole?: string;
  content: string;
}): ModerationResult {
  const checks: Array<{ key: 'authorName' | 'authorRole' | 'content'; value: string }> = [
    { key: 'authorName', value: fields.authorName || '' },
    { key: 'authorRole', value: fields.authorRole || '' },
    { key: 'content', value: fields.content || '' },
  ];

  // Check anti-link across all fields first
  for (const item of checks) {
    if (item.value && containsLink(item.value)) {
      return {
        allowed: false,
        reason: 'link',
        field: item.key,
        messageId: 'Link, domain, atau URL tidak diperbolehkan di kolom komentar.',
        messageEn: 'Links, domains, and URLs are not allowed in comments.',
      };
    }
  }

  // Check anti-toxic across all fields
  for (const item of checks) {
    if (item.value && containsToxicLanguage(item.value)) {
      return {
        allowed: false,
        reason: 'toxic',
        field: item.key,
        messageId: 'Komentar mengandung bahasa kasar atau tidak pantas. Harap gunakan bahasa yang sopan.',
        messageEn: 'Please keep comments respectful. Profanity, slurs, or coded offensive language is not allowed.',
      };
    }
  }

  return { allowed: true };
}
