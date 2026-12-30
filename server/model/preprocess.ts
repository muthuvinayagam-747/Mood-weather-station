/**
 * Text preprocessing module for Mood Weather Station.
 * Performs lowercase conversion, contraction expansion, punctuation cleaning,
 * stopword filtering (preserving negation words), lightweight suffix stemming,
 * and negation-aware tokenization.
 */

const CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bcan't\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/\bn't\b/g, ' not'],
  [/\bi'm\b/g, 'i am'],
  [/\bwe're\b/g, 'we are'],
  [/\bthey're\b/g, 'they are'],
  [/\byou're\b/g, 'you are'],
  [/\bit's\b/g, 'it is'],
  [/\bthat's\b/g, 'that is'],
  [/\bwhat's\b/g, 'what is'],
  [/\bhe's\b/g, 'he is'],
  [/\bshe's\b/g, 'she is'],
  [/\bi've\b/g, 'i have'],
  [/\bwe've\b/g, 'we have'],
  [/\bi'll\b/g, 'i will'],
  [/\bi'd\b/g, 'i would'],
];

// Function words and domain-neutral temporal/filler words that add noise
// across all seven moods. Negation words are deliberately preserved.
const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'while', 'of', 'at', 'by', 'for',
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before',
  'after', 'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off',
  'over', 'under', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how',
  'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such',
  'than', 'too', 'only', 'own', 'same', 'is', 'am', 'are', 'was', 'were', 'be',
  'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
  'shall', 'should', 'could', 'might', 'must', 'i', 'me', 'my', 'myself', 'we',
  'our', 'ours', 'you', 'your', 'he', 'him', 'his', 'she', 'her', 'it', 'its',
  'they', 'them', 'their', 'this', 'that', 'these', 'those', 'as', 'until', 'just',
  'also', 'even', 'back', 'get', 'got', 'going', 'went', 'made', 'make', 'makes',
  'thing', 'things', 'way', 'still', 'always', 'every', 'everyone', 'everything',
  'anyone', 'anything', 'nobody', 'something', 'much', 'many', 'like', 'really',
  'very', 'so', 'quite', 'pretty', 'completely', 'totally', 'utterly', 'deeply',
  'truly', 'absolutely', 'super', 'literally', 'feel', 'feels', 'feeling', 'felt',
  'day', 'days', 'today', 'tonight', 'tomorrow', 'yesterday', 'morning',
  'afternoon', 'evening', 'night', 'week', 'weekend', 'month', 'months', 'year',
  'time', 'hour', 'hours', 'minute', 'minutes', 'moment', 'moments', 'whole',
  'entire', 'another', 'again', 'already', 'almost', 'around', 'because', 'since',
  'though', 'left', 'keep', 'keeps', 'kept', 'seem', 'seems', 'look', 'looks',
  'right', 'now', 'front', 'inside', 'outside', 'someone', 'people', 'person',
  'one', 'two', 'three', 'five', 'first', 'last', 'next', 'long', 'away',
]);

const NEGATION_WORDS = new Set(['not', 'no', 'never', 'cannot', 'barely', 'hardly']);

/**
 * Lightweight English stemmer tailored for emotion vocabulary normalization.
 * Maps morphological variants (e.g., happy/happiness/happily, excited/excitement,
 * terrified/terrifies/terrifying, bored/boring/boredom) to a shared stem.
 */
export function stemToken(word: string): string {
  if (word.length <= 3) return word;

  // Handle common emotional noun/adverb/verb forms directly
  const irregular: Record<string, string> = {
    happiness: 'happy',
    happily: 'happy',
    happier: 'happy',
    sadness: 'sad',
    sadly: 'sad',
    angrily: 'angry',
    angered: 'angry',
    anger: 'angry',
    excitement: 'excite',
    exciting: 'excite',
    excited: 'excite',
    excitedly: 'excite',
    calms: 'calm',
    calmed: 'calm',
    calming: 'calm',
    calmness: 'calm',
    calmly: 'calm',
    boredom: 'bore',
    bored: 'bore',
    boring: 'bore',
    fearful: 'fear',
    fearing: 'fear',
    feared: 'fear',
    fears: 'fear',
    terrifies: 'terrify',
    terrified: 'terrify',
    terrifying: 'terrify',
    frightened: 'fright',
    frightening: 'fright',
    fright: 'fright',
    scared: 'scare',
    scary: 'scare',
    scaring: 'scare',
    anxiety: 'anxious',
    anxiously: 'anxious',
    panic: 'panic',
    panicked: 'panic',
    panicking: 'panic',
    frustrated: 'frustrate',
    frustrating: 'frustrate',
    frustration: 'frustrate',
    infuriated: 'infuriate',
    infuriating: 'infuriate',
    outraged: 'outrage',
    outrageous: 'outrage',
    furious: 'furious',
    furiously: 'furious',
    livid: 'livid',
    lonely: 'lonely',
    loneliness: 'lonely',
    heartbroken: 'heartbreak',
    heartbreaking: 'heartbreak',
    depressed: 'depress',
    depressing: 'depress',
    depression: 'depress',
    miserable: 'miserable',
    miserably: 'miserable',
    misery: 'miserable',
    sorrow: 'sorrow',
    sorrowful: 'sorrow',
    grieving: 'grief',
    grieved: 'grief',
    crying: 'cry',
    cried: 'cry',
    cries: 'cry',
    tears: 'tear',
    teary: 'tear',
    smiling: 'smile',
    smiled: 'smile',
    smiles: 'smile',
    laughing: 'laugh',
    laughed: 'laugh',
    laughter: 'laugh',
    joyful: 'joy',
    joyous: 'joy',
    cheerful: 'cheer',
    cheered: 'cheer',
    cheering: 'cheer',
    cheers: 'cheer',
    delighted: 'delight',
    delightful: 'delight',
    thrilled: 'thrill',
    thrilling: 'thrill',
    grateful: 'grateful',
    gratitude: 'grateful',
    blessed: 'bless',
    wonderful: 'wonder',
    peaceful: 'peace',
    peacefully: 'peace',
    serene: 'serene',
    serenity: 'serene',
    relaxed: 'relax',
    relaxing: 'relax',
    relaxation: 'relax',
    tranquil: 'tranquil',
    tranquility: 'tranquil',
    soothing: 'soothe',
    soothed: 'soothe',
    restful: 'rest',
    resting: 'rest',
    rested: 'rest',
    yawning: 'yawn',
    yawned: 'yawn',
    yawns: 'yawn',
    monotonous: 'monoton',
    monotony: 'monoton',
    tedious: 'tedious',
    repetitive: 'repeat',
    uninteresting: 'uninterest',
    unengaged: 'unengage',
    unmotivated: 'unmotivate',
    worried: 'worry',
    worrying: 'worry',
    worries: 'worry',
    nervous: 'nervous',
    nervously: 'nervous',
    dread: 'dread',
    dreading: 'dread',
    dreaded: 'dread',
    trembling: 'tremble',
    trembled: 'tremble',
    alarmed: 'alarm',
    alarming: 'alarm',
    shocked: 'shock',
    disappointed: 'disappoint',
    disappointing: 'disappoint',
    disappointment: 'disappoint',
    discouraged: 'discourage',
    gloomy: 'gloom',
    melancholy: 'melancholy',
    hopeless: 'hopeless',
    irritated: 'irritate',
    irritating: 'irritate',
    annoyed: 'annoy',
    annoying: 'annoy',
    enraged: 'rage',
    raging: 'rage',
    achieved: 'achieve',
    achievement: 'achieve',
    achieving: 'achieve',
    celebrating: 'celebrate',
    celebration: 'celebrate',
    celebrate: 'celebrate',
    anticipation: 'anticipate',
    ecstatic: 'ecstatic',
    pumped: 'pump',
    stoked: 'stoke',
    eager: 'eager',
    eagerly: 'eager',
    exhilarated: 'exhilarate',
    exhilarating: 'exhilarate',
    nightmares: 'nightmare',
    startled: 'startle',
    meditating: 'meditate',
    meditation: 'meditate',
    breathing: 'breathe',
    breath: 'breathe',
    breaths: 'breathe',
  };

  if (irregular[word]) return irregular[word];

  let w = word;
  if (w.length > 5 && w.endsWith('iness')) return w.slice(0, -5) + 'y';
  if (w.length > 5 && w.endsWith('ment')) w = w.slice(0, -4);
  else if (w.length > 5 && w.endsWith('ness')) w = w.slice(0, -4);
  else if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith('ly')) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);

  return w;
}

export interface PreprocessedResult {
  cleanedText: string;
  /** Original unstemmed filtered tokens for user-readable display and highlighting. */
  displayTokens: string[];
  /** Maps stemmed feature back to original surface word(s) found in the input. */
  stemToOriginal: Map<string, string[]>;
  /** Model feature tokens (stemmed unigrams + short-range negation bigrams). */
  features: string[];
}

export function cleanText(rawText: string): string {
  let text = rawText.toLowerCase().trim();
  text = text.replace(/[\u2018\u2019]/g, "'");
  for (const [pattern, replacement] of CONTRACTIONS) {
    text = text.replace(pattern, replacement);
  }
  text = text.replace(/[^a-z\s]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

export function tokenize(rawText: string): PreprocessedResult {
  const cleanedText = cleanText(rawText);
  if (!cleanedText) {
    return {
      cleanedText: '',
      displayTokens: [],
      stemToOriginal: new Map(),
      features: [],
    };
  }

  const rawTokens = cleanedText.split(' ').filter((token) => token.length >= 2);

  const displayTokens: string[] = [];
  const stemToOriginal = new Map<string, string[]>();
  const features: string[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const raw = rawTokens[i];
    if (STOPWORDS.has(raw)) continue;

    displayTokens.push(raw);
    const stem = stemToken(raw);

    const existing = stemToOriginal.get(stem);
    if (existing) {
      if (!existing.includes(raw)) existing.push(raw);
    } else {
      stemToOriginal.set(stem, [raw]);
    }

    features.push(stem);

    if (NEGATION_WORDS.has(raw)) {
      // Attach negation tag to the next content word to distinguish "not happy" from "happy"
      for (let look = 1; look <= 2 && i + look < rawTokens.length; look++) {
        const nextRaw = rawTokens[i + look];
        if (!STOPWORDS.has(nextRaw) && !NEGATION_WORDS.has(nextRaw)) {
          const nextStem = stemToken(nextRaw);
          features.push(`${raw}_${nextStem}`);
          stemToOriginal.set(`${raw}_${nextStem}`, [raw, nextRaw]);
          break;
        }
      }
    }
  }

  return { cleanedText, displayTokens, stemToOriginal, features };
}
