/**
 * Vedic Svara Marks, Tone Accents, and Vedic Extensions Unicode Data
 * Exact Unicode representations as per Unicode 15.0+ Devanagari & Vedic Extensions blocks
 */

export const VEDIC_SVARA_MARKS = [
  {
    char: '\u0951',
    display: '◌॑',
    name: 'उदात्त / स्वरित (Udātta / Svarita)',
    code: 'U+0951',
    description: 'ऊर्ध्वरेखा (Vertical stroke above letter)',
    isCombining: true,
    isPrimary: true
  },
  {
    char: '\u0952',
    display: '◌॒',
    name: 'अनुदात्त (Anudātta)',
    code: 'U+0952',
    description: 'अधोरेखा (Horizontal stroke below letter)',
    isCombining: true,
    isPrimary: true
  },
  {
    char: '\u1CDA',
    display: '◌᳚',
    name: 'दीर्घ स्वरित (Dīrgha Svarita)',
    code: 'U+1CDA',
    description: 'द्वि-ऊर्ध्वरेखा (Double vertical stroke above - Vedic tone double svarita)',
    isCombining: true,
    isPrimary: true
  },
  {
    char: '\u0951\u0951',
    display: '◌॑॑',
    name: 'द्वि-स्वरित (2× U+0951)',
    code: 'U+0951 U+0951',
    description: 'प्रचलित द्विरुक्त ऊर्ध्वरेखा',
    isCombining: true,
    isPrimary: true
  },
  {
    char: '\u1CDB',
    display: '◌᳛',
    name: 'त्रि-स्वरित (Triple Svarita)',
    code: 'U+1CDB',
    description: 'त्रि-ऊर्ध्वरेखा (Vedic tone triple svarita)',
    isCombining: true
  },
  {
    char: '\u1CD0',
    display: '◌᳐',
    name: 'कर्षण (Karṣaṇa)',
    code: 'U+1CD0',
    description: 'Vedic Tone Karshana',
    isCombining: true
  },
  {
    char: '\u1CD1',
    display: '◌᳑',
    name: 'शर (Śara)',
    code: 'U+1CD1',
    description: 'Vedic Tone Shara',
    isCombining: true
  },
  {
    char: '\u1CD2',
    display: '◌᳒',
    name: 'प्रेङ्ख (Preṅkha)',
    code: 'U+1CD2',
    description: 'Vedic Tone Prenkha',
    isCombining: true
  },
  {
    char: '\u1CD3',
    display: '᳓',
    name: 'निःश्वास (Niḥśvāsa)',
    code: 'U+1CD3',
    description: 'Vedic Sign Nihshvasa',
    isCombining: false
  },
  {
    char: '\u1CD4',
    display: '◌᳔',
    name: 'यजुर्वेदीय मध्यरेखा स्वरित',
    code: 'U+1CD4',
    description: 'Vedic Sign Yajurvedic Midline Svarita',
    isCombining: true
  },
  {
    char: '\u1CD5',
    display: '◌᳕',
    name: 'Yajurvedic Aggravated Independent Svarita',
    code: 'U+1CD5',
    description: 'Vedic Tone Yajurvedic Aggravated Independent Svarita',
    isCombining: true
  },
  {
    char: '\u1CD6',
    display: '◌᳖',
    name: 'Yajurvedic Independent Svarita',
    code: 'U+1CD6',
    description: 'Vedic Tone Yajurvedic Independent Svarita',
    isCombining: true
  },
  {
    char: '\u1CD8',
    display: '◌᳘',
    name: 'अधश्चन्द्र (Candra Below)',
    code: 'U+1CD8',
    description: 'Vedic Tone Candra Below',
    isCombining: true
  },
  {
    char: '\u1CD9',
    display: '◌᳙',
    name: 'Kathaka Independent Svarita (Schroeder)',
    code: 'U+1CD9',
    description: 'Vedic Tone Yajurvedic Kathaka Independent Svarita Schroeder',
    isCombining: true
  },
  {
    char: '\u1CDD',
    display: '◌᳝',
    name: 'अधोबिन्दु (Dot Below)',
    code: 'U+1CDD',
    description: 'Vedic Tone Dot Below',
    isCombining: true
  },
  {
    char: '\u1CDE',
    display: '◌᳞',
    name: 'Two Dots Below',
    code: 'U+1CDE',
    description: 'Vedic Tone Two Dots Below',
    isCombining: true
  },
  {
    char: '\u1CDF',
    display: '◌᳟',
    name: 'Three Dots Below',
    code: 'U+1CDF',
    description: 'Vedic Tone Three Dots Below',
    isCombining: true
  },
  {
    char: '\u1CE0',
    display: '◌᳠',
    name: 'Rigvedic Kashmiri Independent Svarita',
    code: 'U+1CE0',
    description: 'Vedic Tone Rigvedic Kashmiri Independent Svarita',
    isCombining: true
  },
  {
    char: '\u1CDC',
    display: '◌᳜',
    name: 'काठक अनुदात्त (Kathaka Anudatta)',
    code: 'U+1CDC',
    description: 'Vedic Tone Kathaka Anudatta',
    isCombining: true
  },
  {
    char: '\u0953',
    display: '◌॓',
    name: 'ऋग्वैदिक मन्द्र स्वर (Grave)',
    code: 'U+0953',
    description: 'Devanagari Grave Accent',
    isCombining: true
  },
  {
    char: '\u0954',
    display: '◌॔',
    name: 'ऋग्वैदिक तीव्र स्वर (Acute)',
    code: 'U+0954',
    description: 'Devanagari Acute Accent',
    isCombining: true
  },
  {
    char: '\u1CF5',
    display: 'ᳵ',
    name: 'जिह्वामूलीय (Jihvāmūlīya)',
    code: 'U+1CF5',
    description: 'क / ख पूर्व अर्धविसर्ग',
    isCombining: false
  },
  {
    char: '\u1CF6',
    display: 'ᳶ',
    name: 'उपध्मानीय (Upadhmānīya)',
    code: 'U+1CF6',
    description: 'प / फ पूर्व अर्धविसर्ग',
    isCombining: false
  },
  {
    char: '\u1CEA',
    display: 'ᳪ',
    name: 'Anusvara Bahirgomukha',
    code: 'U+1CEA',
    description: 'Vedic Sign Anusvara Bahirgomukha',
    isCombining: false
  },
  {
    char: '\uA8F3',
    display: '\uA8F3',
    name: 'यजुर्वेदीय अनुस्वार (gum̐)',
    code: 'U+A8F3',
    description: 'Devanagari Sign Candrabindu Virama',
    isCombining: false
  },
  {
    char: '३',
    display: '३',
    name: 'प्लुत (Pluta Elongation Mark)',
    code: 'U+0969',
    description: 'प्लुतस्वरस्य परिमाणसूचकः (३ मात्रा)',
    isCombining: false
  }
];

export const VEDIC_SAMPLE_TEXTS = [
  {
    id: 'sri-sukta',
    title: 'श्रीसूक्तम् (Śrī Sūkta - Rigveda Khila)',
    content: `ॐ हिर॑ण्यवर्णां॒ हरि॑णीं सु॒वर्ण॑रज॒तस्र॑जाम् ।
च॒न्द्रां हि॒रण्म॑यीं ल॒क्ष्मीं जात॑वेदो म॒ आव॑ह ॥ १ ॥

तां म॒ आव॑ह॒ जात॑वेदो ल॒क्ष्मीमन॑पगा॒मिनी॑म् ।
यस्यां॒ हिर॑ण्यं वि॒न्देयं॒ गामश्वं॒ पुरु॑षान॒हम् ॥ २ ॥

अश्वपू॒र्वां र॑थम॒ध्यां ह॒स्तिना॑दप्र॒बोधि॑नीम् ।
श्रियं॑ दे॒वीमुप॑ह्वये॒ श्रीर्मा॑ दे॒वी जु॑षताम् ॥ ३ ॥`
  },
  {
    id: 'rigveda-1-1',
    title: 'ऋग्वेदः १.१ (Agni Sūkta)',
    content: `ॐ अ॒ग्निमी॑ळे पु॒रोहि॑तं य॒ज्ञस्य॑ दे॒वमृ॒त्विज॑म् ।
होता॑रं रत्न॒धात॑मम् ॥ १ ॥

अ॒ग्निः पूर्वे॑भि॒रृषि॑भि॒रीड्यो॒ नूत॑नैरु॒त ।
स दे॒वाँ एह व॑क्षति ॥ २ ॥

अ॒ग्निना॑ र॒यिम॑श्नव॒त्पोष॑मे॒व दि॒वेदि॑वे ।
य॒शसं॑ वी॒रव॑त्त॒मम् ॥ ३ ॥`
  },
  {
    id: 'gayatri-mantra',
    title: 'गायत्री मन्त्रः (Gāyatrī Mantra)',
    content: `ॐ भूर्भुवः॒ स्वः॑ ।
तत्सवितुर्वरे॑ण्यं॒ भर्गो॑ दे॒वस्य॑ धीमहि ।
धियो॒ यो नः॑ प्रचो॒दया॑त् ॥`
  },
  {
    id: 'isavasya',
    title: 'ईशावास्योपनिषत् (Īśāvāsyopaniṣad)',
    content: `ॐ ई॒शा वा॒स्य॑मि॒दꣳ सर्वं॒ यत्किञ्च॒ जग॑त्यां॒ जग॑त् ।
तेन॑ त्य॒क्तेन॑ भुञ्जीथा॒ मा गृ॑धः कस्य॑स्वि॒द्धन॑म् ॥ १ ॥

कु॒र्वन्ने॒वेह कर्मा॑णि जिजीवि॒षेच्छ॒तꣳ समाः॑ ।
ए॒वं त्वयि॒ नान्यथे॒तोऽस्ति॒ न कर्म॑ लिप्यते॒ नरे॑ ॥ २ ॥`
  },
  {
    id: 'purusha-sukta',
    title: 'पुरुषसूक्तम् (Puruṣa Sūkta)',
    content: `ॐ स॒हस्र॑शीर्षा॒ पुरु॑षः सहस्रा॒क्षः स॒हस्र॑पात् ।
स भूमिं॑ वि॒श्वतो॑ वृ॒त्वात्य॑तिष्ठद्दशाङ्गु॒लम् ॥ १ ॥

पुरु॑ष ए॒वेदꣳ सर्वं॒ यद्भू॒तं यच्च॒ भव्य॑म् ।
उ॒तामृ॑त॒त्वस्येशानो॒ यदन्ने॑नाति॒रोह॑ति ॥ २ ॥`
  }
];
