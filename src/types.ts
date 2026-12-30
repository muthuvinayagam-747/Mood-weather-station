export type MoodLabel =
  | 'Happy'
  | 'Sad'
  | 'Angry'
  | 'Excited'
  | 'Calm'
  | 'Bored'
  | 'Fearful';

export interface ContributingWord {
  word: string;
  score: number;
  tfidf: number;
  isBigram: boolean;
}

export interface MoodProbability {
  mood: MoodLabel;
  weather: string;
  emoji: string;
  accentHex: string;
  probability: number;
}

export interface PredictionResult {
  text: string;
  mood: MoodLabel;
  weather: string;
  emoji: string;
  description: string;
  accentHex: string;
  surfaceTint: string;
  borderTint: string;
  textAccent: string;
  confidence: number;
  explanation: string;
  contributingWords: ContributingWord[];
  highlightWords: string[];
  probabilities: MoodProbability[];
  tokens: string[];
  matchedTokenCount: number;
  unknownTokenCount: number;
}

export interface HistoryEntry extends PredictionResult {
  id: string;
  timestamp: string;
}

export interface MoodDefinition {
  mood: MoodLabel;
  weather: string;
  emoji: string;
  description: string;
  accentHex: string;
  surfaceTint: string;
  borderTint: string;
  textAccent: string;
}

export interface ClassMetrics {
  mood: MoodLabel;
  weather: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface ModelInfoResponse {
  model: {
    name: string;
    preprocessing: string[];
    featureExtraction: string;
    classifier: string;
  };
  moods: MoodDefinition[];
  dataset: {
    totalSamples: number;
    coreSamples: number;
    studentSamples: number;
    vocabularySize: number;
    alpha: number;
    classDistribution: Array<{
      mood: MoodLabel;
      weather: string;
      emoji: string;
      total: number;
      core: number;
      student: number;
    }>;
  };
  evaluation: {
    trainSize: number;
    testSize: number;
    testRatio: number;
    randomSeed: number;
    accuracy: number;
    macroPrecision: number;
    macroRecall: number;
    macroF1: number;
    weightedPrecision: number;
    weightedRecall: number;
    weightedF1: number;
    perClass: ClassMetrics[];
    confusionMatrix: number[][];
    labels: MoodLabel[];
  };
}
