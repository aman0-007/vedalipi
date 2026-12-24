/**
 * Sanskrit & Vedic Phonetic Transliteration Engine (Hinglish / Roman -> Devanagari Sanskrit)
 * Provides smart dictionary lookup + algorithmic phonetic fallback for Sanskrit words.
 */

// 1. Curated Sanskrit Lexicon for common greetings, philosophical terms, Vedic concepts, pronouns, verbs
export const SANSKRIT_DICT = {
  // Greetings & Conversational
  'namaste': ['नमस्ते', 'नमस् ते', 'नमः'],
  'namaskar': ['नमस्कारः', 'नमस्कार'],
  'namaskara': ['नमस्कारः', 'नमस्कार'],
  'namaskaram': ['नमस्कारम्'],
  'pranam': ['प्रणामः', 'प्रणाम'],
  'pranama': ['प्रणामः', 'प्रणाम'],
  'swagatam': ['स्वागतम्'],
  'svagatam': ['स्वागतम्'],
  'dhanyavad': ['धन्यवादः', 'धन्यवाद'],
  'dhanyavada': ['धन्यवादः', 'धन्यवाद'],
  'kripa': ['कृपया', 'कृपा'],
  'kripaya': ['कृपया'],
  'shubham': ['शुभम्', 'शुभ'],
  'suprabhatam': ['सुप्रभातम्'],
  'shubharatri': ['शुभरात्रिः', 'शुभरात्रि'],
  'punarmilana': ['पुनर्मीलनाय', 'पुनर्मिलनम्'],
  'kushalam': ['कुशलम्'],
  'katham': ['कथम्'],
  'asti': ['अस्ति'],
  'nasti': ['नास्ति'],
  'am': ['आम्'],
  'na': ['न'],

  // Sacred & Vedic Terms
  'om': ['ॐ', 'ओम्'],
  'aum': ['ॐ', 'ओम्'],
  'shanti': ['शान्तिः', 'शान्ति'],
  'shaanti': ['शान्तिः', 'शान्ति'],
  'shantih': ['शान्तिः'],
  'sanskrit': ['संस्कृतम्', 'संस्कृत'],
  'samskrit': ['संस्कृतम्', 'संस्कृत'],
  'samskritam': ['संस्कृतम्'],
  'dharma': ['धर्मः', 'धर्म'],
  'karma': ['कर्म', 'कर्मन्'],
  'moksha': ['मोक्षः', 'मोक्ष'],
  'yoga': ['योगः', 'योग'],
  'veda': ['वेदः', 'वेद'],
  'vedah': ['वेदः'],
  'rigveda': ['ऋग्वेदः', 'ऋग्वेद'],
  'samaveda': ['सामवेदः', 'सामवेद'],
  'yajurveda': ['यजुर्वेदः', 'यजुर्वेद'],
  'atharvaveda': ['अथर्ववेदः', 'अथर्ववेद'],
  'upanishad': ['उपनिषद्', 'उपनिषत्'],
  'sukta': ['सूक्तम्', 'सूक्त'],
  'suktam': ['सूक्तम्'],
  'mantra': ['मन्त्रः', 'मन्त्रम्', 'मन्त्र'],
  'mantram': ['मन्त्रम्'],
  'gayatri': ['गायत्री'],
  'stotra': ['स्तोत्रम्', 'स्तोत्र'],
  'sloka': ['श्लोकः', 'श्लोक'],
  'shloka': ['श्लोकः', 'श्लोक'],
  'sutra': ['सूत्रम्', 'सूत्र'],
  'brahman': ['ब्रह्म', 'ब्रह्मा'],
  'brahma': ['ब्रह्मा', 'ब्रह्म'],
  'atman': ['आत्मा', 'आत्मन्'],
  'atma': ['आत्मा'],
  'paramatman': ['परमात्मा', 'परमात्मन्'],
  'purusha': ['पुरुषः', 'पुरुष'],
  'prakriti': ['प्रकृतिः', 'प्रकृति'],
  'maya': ['माया'],
  'satya': ['सत्यम्', 'सत्य'],
  'satyam': ['सत्यम्'],
  'ananda': ['आनन्दः', 'आनन्द'],
  'jnana': ['ज्ञानम्', 'ज्ञान'],
  'gyan': ['ज्ञानम्', 'ज्ञान'],
  'vidya': ['विद्या'],
  'avidya': ['अविद्या'],
  'guru': ['गुरुः', 'गुरु'],
  'guruh': ['गुरुः'],
  'shishya': ['शिष्यः', 'शिष्य'],
  'acharya': ['आचार्यः', 'आचार्य'],
  'rishi': ['ऋषिः', 'ऋषि'],
  'muni': ['मुनिः', 'मुनि'],
  'ashrama': ['आश्रमः', 'आश्रम'],
  'ashram': ['आश्रमः', 'आश्रम'],
  'yajna': ['यज्ञः', 'यज्ञ'],
  'homa': ['होमः', 'होम'],
  'havan': ['हवनम्', 'हवन'],
  'ahuti': ['आहुतिः', 'आहुति'],
  'tapas': ['तपः', 'तपस्या'],
  'dhyana': ['ध्यानम्', 'ध्यान'],
  'samadhi': ['समाधिः', 'समाधि'],
  'pranayama': ['प्राणायामः', 'प्राणायाम'],
  'ahimsa': ['अहिंसा'],

  // Deities & Personalities
  'krishna': ['कृष्णः', 'कृष्ण'],
  'ram': ['रामः', 'राम'],
  'rama': ['रामः', 'राम'],
  'shiva': ['शिवः', 'शिव'],
  'siva': ['शिवः', 'शिव'],
  'vishnu': ['विष्णुः', 'विष्णु'],
  'ganesha': ['गणेशः', 'गणेश'],
  'ganapati': ['गणपतिः', 'गणपति'],
  'hanuman': ['हनुमान्', 'हनुमत्'],
  'durga': ['दुर्गा'],
  'lakshmi': ['लक्ष्मीः', 'लक्ष्मी'],
  'saraswati': ['सरस्वती'],
  'parvati': ['पार्वती'],
  'kali': ['काली'],
  'surya': ['सूर्यः', 'सूर्य'],
  'chandra': ['चन्द्रः', 'चन्द्र'],
  'agni': ['अग्निः', 'अग्नि'],
  'agnim': ['अग्निम्'],
  'indra': ['इन्द्रः', 'इन्द्र'],
  'varuna': ['वरुणः', 'वरुण'],
  'vayu': ['वायुः', 'वायु'],
  'soma': ['सोमः', 'सोम'],
  'yama': ['यमः', 'यम'],
  'arjuna': ['अर्जुनः', 'अर्जुन'],
  'sita': ['सीता'],
  'radha': ['राधा'],
  'radhe': ['राधे'],
  'bhagavan': ['भगवान्'],
  'ishwara': ['ईश्वरः', 'ईश्वर'],
  'deva': ['देवः', 'देव'],
  'devi': ['देवी'],
  'devata': ['देवता'],

  // Pronouns & Particles
  'aham': ['अहम्'],
  'tvam': ['त्वम्'],
  'sah': ['सः'],
  'saa': ['सा'],
  'tat': ['तत्'],
  'vayam': ['वयम्'],
  'yuyam': ['यूयम्'],
  'te': ['ते'],
  'etad': ['एतत्'],
  'ayam': ['अयम्'],
  'iyam': ['इयम्'],
  'idam': ['इदम्'],
  'cha': ['च'],
  'api': ['अपि'],
  'eva': ['एव'],
  'iti': ['इति'],
  'iva': ['इव'],
  'yatha': ['यथा'],
  'tatha': ['तथा'],
  'yada': ['यदा'],
  'tada': ['तदा'],
  'kada': ['कदा'],
  'atra': ['अत्र'],
  'tatra': ['तत्र'],
  'kutra': ['कुत्र'],
  'sarvatra': ['सर्वत्र'],
  'kim': ['किम्'],
  'sarve': ['सर्वे'],
  'sarvam': ['सर्वम्', 'सर्व'],

  // Common Verbs
  'bhavati': ['भवति'],
  'bhavanti': ['भवन्ति'],
  'bhavasi': ['भवसि'],
  'bhavami': ['भवामि'],
  'karoti': ['करोति'],
  'kurvanti': ['कुर्वन्ति'],
  'karosi': ['करोषि'],
  'karomi': ['करोमि'],
  'kuru': ['कुरु'],
  'gacchati': ['गच्छति'],
  'agacchati': ['आगच्छति'],
  'pathati': ['पठति'],
  'likhati': ['लिखति'],
  'vadati': ['वदति'],
  'pashyati': ['पश्यति'],
  'shrinoti': ['शृणोति'],
  'janati': ['जानाति'],
  'dadati': ['ददाति'],
  'icfhati': ['इच्छति'],
  'namami': ['नमामि'],

  // Nouns & Entities
  'mitra': ['मित्रम्', 'मित्रः', 'मित्र'],
  'mitram': ['मित्रम्'],
  'desha': ['देशः', 'देश'],
  'bharat': ['भारतम्', 'भारत'],
  'bharata': ['भारतम्', 'भारत'],
  'mata': ['माता'],
  'pita': ['पिता'],
  'janani': ['जननी'],
  'bhrata': ['भ्राता'],
  'putra': ['पुत्रः', 'पुत्र'],
  'putri': ['पुत्री'],
  'kanya': ['कन्या'],
  'nari': ['नारी'],
  'raja': ['राजा'],
  'griha': ['गृहम्', 'गृह'],
  'griham': ['गृहम्'],
  'vanam': ['वनम्', 'वन'],
  'jalam': ['जलम्', 'जल'],
  'pushpam': ['पुष्पम्', 'पुष्प'],
  'phalam': ['फलम्', 'फल'],
  'vriksha': ['वृक्षः', 'वृक्ष'],
  'nadI': ['नदी'],
  'nadi': ['नदी'],
  'sagara': ['सागरः', 'सागर'],
  'parvata': ['पर्वतः', 'पर्वत'],
  'surabhi': ['सुरभिः'],
  'dhenu': ['धेनुः'],
  'ashwa': ['अश्वः', 'अश्व'],
  'gaja': ['गजः', 'गज']
};

// 2. Algorithmic Phonetic Transliteration Rules (longest key first)
const CONSONANTS = [
  ['cchh', 'च्छ'], ['shth', 'ष्ठ'],
  ['cch', 'च्छ'], ['sht', 'ष्ट'], ['shn', 'ष्ण'],
  ['ksh', 'क्ष'], ['shh', 'ष'], ['chh', 'छ'], ['dny', 'ज्ञ'], ['jny', 'ज्ञ'],
  ['kh', 'ख'], ['gh', 'घ'], ['ch', 'च'], ['jh', 'झ'],
  ['th', 'थ'], ['dh', 'ध'], ['ph', 'फ'], ['bh', 'भ'], ['sh', 'श'],
  ['gy', 'ज्ञ'], ['jn', 'ज्ञ'],
  ['k', 'क'], ['g', 'ग'], ['c', 'च'], ['j', 'ज'],
  ['t', 'त'], ['d', 'द'], ['n', 'न'], ['p', 'प'], ['f', 'फ'], ['b', 'ब'], ['m', 'म'],
  ['y', 'य'], ['r', 'र'], ['l', 'ल'], ['v', 'व'], ['w', 'व'], ['s', 'स'], ['h', 'ह'],
  ['x', 'क्ष']
];

// Capitals mark sounds that lowercase Latin letters cannot express
const CAPITAL_CONSONANTS = [
  ['Th', 'ठ'], ['Dh', 'ढ'], ['Sh', 'ष'],
  ['T', 'ट'], ['D', 'ड'], ['N', 'ण'], ['S', 'ष'], ['L', 'ळ']
];

const VOWELS = [
  ['aa', 'आ', 'ा'], ['ee', 'ई', 'ी'], ['ii', 'ई', 'ी'], ['oo', 'ऊ', 'ू'], ['uu', 'ऊ', 'ू'],
  ['ai', 'ऐ', 'ै'], ['au', 'औ', 'ौ'], ['ou', 'औ', 'ौ'],
  ['a', 'अ', ''], ['i', 'इ', 'ि'], ['u', 'उ', 'ु'], ['e', 'ए', 'े'], ['o', 'ओ', 'ो']
];

const VOCALIC_R = ['ri', 'ऋ', 'ृ'];

const CAPITAL_VOWELS = [
  ['Ri', 'ऋ', 'ृ'], ['R', 'ऋ', 'ृ'], ['A', 'आ', 'ा'], ['I', 'ई', 'ी'], ['U', 'ऊ', 'ू']
];

const CAPITAL_SIGNS = [['M', 'ं'], ['H', 'ः']];

const VIRAMA = '्';

/**
 * Transliterate arbitrary Latin/Hinglish string to Devanagari.
 *
 * Plain `ri` is ambiguous: it is read as ऋ at the start of a word (rishi) and as
 * रि elsewhere (hari, priya). `alternateRi` gives the other reading where one
 * exists: रि at the start and ृ after a consonant (kripa).
 *
 * @param {string} input 
 * @param {{ alternateRi?: boolean }} [options]
 * @returns {string}
 */
export function transliterateLatinToDevanagari(input, { alternateRi = false } = {}) {
  if (!input) return '';
  const s = input.trim();

  // Special symbols
  if (/^(om|aum)$/i.test(s)) return 'ॐ';

  let res = '';
  let i = 0;
  let prevWasConsonant = false;

  while (i < s.length) {
    // A capital with no meaning of its own reads as its lowercase letter
    const rest = s.slice(i);
    const lowerRest = rest[0].toLowerCase() + rest.slice(1);
    const find = (table, text) => table.find(([key]) => text.startsWith(key));

    const atWordStart = i === 0 || !/[a-z]/i.test(s[i - 1]);
    const riIsVocalic = /^ri(?![aeiou])/.test(lowerRest)
      && (atWordStart ? !alternateRi : alternateRi && prevWasConsonant);

    const vowel = find(CAPITAL_VOWELS, rest)
      || (riIsVocalic && VOCALIC_R)
      || find(VOWELS, lowerRest);
    if (vowel) {
      const [key, initial, matra] = vowel;
      // After a consonant drop its virama and attach the matra
      res = prevWasConsonant ? res.slice(0, -1) + matra : res + initial;
      prevWasConsonant = false;
      i += key.length;
      continue;
    }

    const sign = find(CAPITAL_SIGNS, rest);
    if (sign && !atWordStart) {
      res += sign[1];
      prevWasConsonant = false;
      i += 1;
      continue;
    }

    const consonant = find(CAPITAL_CONSONANTS, rest) || find(CONSONANTS, lowerRest);
    if (consonant) {
      let [key, char] = consonant;
      if (key === 'n') {
        // The nasal takes the place of articulation of the following stop
        const next = rest.slice(1);
        if (/^[kgx]/.test(next)) char = 'ङ';
        else if (/^[cj]/.test(next)) char = 'ञ';
        else if (/^[TD]/.test(next)) char = 'ण';
      }
      res += char + VIRAMA;
      prevWasConsonant = true;
      i += key.length;
      continue;
    }

    res += s[i];
    prevWasConsonant = false;
    i++;
  }

  // If word ends with virama, in normal Sanskrit input, provide clean stem by default
  return res;
}

/**
 * Generate suggestions for the currently typed Latin word. The first one is what
 * Space inserts, so literal readings come before guesses at a longer word.
 * @param {string} rawWord 
 * @param {number} maxCount 
 * @returns {Array<string>}
 */
export function getSanskritSuggestions(rawWord, maxCount = 5) {
  if (!rawWord || rawWord.trim().length === 0) return [];
  const word = rawWord.trim();
  const clean = word.toLowerCase();

  const candidates = new Set();
  const literalForms = (text) => [
    transliterateLatinToDevanagari(text),
    transliterateLatinToDevanagari(text, { alternateRi: true })
  ].map((form) => (form.endsWith(VIRAMA) ? form.slice(0, -1) : form));

  // Capitals inside a word (paTha) are deliberate; a leading one may just be
  // sentence case, and all capitals just caps lock
  const hasCapitals = word !== clean;
  const isDeliberate = /[A-Z]/.test(word.slice(1)) && word !== word.toUpperCase();

  // 1. Exact spelling requested through capitals
  if (isDeliberate) literalForms(word).forEach((form) => candidates.add(form));

  // 2. Exact match from Sanskrit Dictionary
  if (Object.hasOwn(SANSKRIT_DICT, clean)) {
    SANSKRIT_DICT[clean].forEach((item) => candidates.add(item));
  }

  // 3. Literal transliteration
  literalForms(clean).forEach((form) => candidates.add(form));
  if (hasCapitals) literalForms(word).forEach((form) => candidates.add(form));

  // 4. Longer dictionary words (e.g. 'shant' -> 'shanti')
  if (clean.length >= 3) {
    Object.entries(SANSKRIT_DICT)
      .filter(([key]) => key !== clean && key.startsWith(clean))
      .slice(0, 2)
      .forEach(([, items]) => candidates.add(items[0]));
  }

  // 5. Common endings: visarga, -m and bare consonant
  const base = transliterateLatinToDevanagari(isDeliberate ? word : clean);
  if (base.endsWith(VIRAMA)) {
    const stem = base.slice(0, -1);
    [stem + 'ः', stem + 'म्', base].forEach((form) => candidates.add(form));
  } else if (clean.endsWith('a')) {
    [base + 'ः', base + 'म्'].forEach((form) => candidates.add(form));
  }

  // 6. Always offer the raw English input as the last choice
  candidates.delete(word);
  return [...candidates].slice(0, maxCount - 1).concat(word);
}
