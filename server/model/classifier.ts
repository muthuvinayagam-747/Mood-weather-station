import fs from 'node:fs';
import path from 'node:path';
import {
  isMoodLabel,
  MOOD_DEFINITIONS,
  MOOD_ORDER,
  type MoodLabel,
} from '../moodConfig.ts';
import { tokenize } from './preprocess.ts';
import { TfidfVectorizer } from './tfidf.ts';

export type SampleSource = 'core' | 'student';

export interface DatasetRow {
  id: number;
  text: string;
  mood: MoodLabel;
  source: SampleSource;
}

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

export interface ClassMetrics {
  mood: MoodLabel;
  weather: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface EvaluationReport {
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
  testSamples: Array<{
    text: string;
    actual: MoodLabel;
    predicted: MoodLabel;
    confidence: number;
    source: SampleSource;
    correct: boolean;
  }>;
}

export interface DatasetSummary {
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
}

/**
 * Simple RFC-4180 CSV line parser supporting quoted fields and escaped quotes.
 */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

export function loadDataset(csvPath: string): DatasetRow[] {
  const content = fs.readFileSync(csvPath, 'utf-8');
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length <= 1) {
    throw new Error(`Dataset at ${csvPath} contains no training rows.`);
  }

  const rows: DatasetRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 4) continue;
    const id = Number.parseInt(cols[0].trim(), 10);
    const text = cols[1].trim();
    const rawMood = cols[2].trim();
    const rawSource = cols[3].trim().toLowerCase();

    if (!Number.isFinite(id) || !text || !isMoodLabel(rawMood)) {
      throw new Error(`Invalid dataset entry at CSV line ${i + 1}: ${lines[i]}`);
    }

    const source: SampleSource = rawSource === 'student' ? 'student' : 'core';
    rows.push({ id, text, mood: rawMood, source });
  }

  return rows;
}

/**
 * Deterministic PRNG (Mulberry32) for reproducible stratified train/test splits.
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(items: T[], rand: () => number): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
}

export function stratifiedSplit(
  rows: DatasetRow[],
  testRatio = 0.2,
  seed = 42,
): { train: DatasetRow[]; test: DatasetRow[] } {
  const byClass = new Map<MoodLabel, DatasetRow[]>();
  for (const label of MOOD_ORDER) {
    byClass.set(label, []);
  }
  for (const row of rows) {
    byClass.get(row.mood)!.push(row);
  }

  const rand = createSeededRandom(seed);
  const train: DatasetRow[] = [];
  const test: DatasetRow[] = [];

  for (const label of MOOD_ORDER) {
    const group = [...byClass.get(label)!];
    shuffleInPlace(group, rand);
    const testCount = Math.max(1, Math.round(group.length * testRatio));
    test.push(...group.slice(0, testCount));
    train.push(...group.slice(testCount));
  }

  return { train, test };
}

/**
 * Multinomial Naive Bayes classifier trained on TF-IDF weighted vectors.
 * Uses Laplace/additive smoothing (alpha) and numerically stable log-sum-exp
 * softmax to produce genuine posterior class probabilities.
 */
export class MoodWeatherClassifier {
  private vectorizer = new TfidfVectorizer();
  private readonly alpha: number;
  private readonly classes: MoodLabel[] = [...MOOD_ORDER];
  private logPriors: Map<MoodLabel, number> = new Map();
  private featureLogProb: Map<MoodLabel, Float64Array> = new Map();
  private trained = false;

  constructor(alpha = 0.2) {
    this.alpha = alpha;
  }

  get isTrained(): boolean {
    return this.trained;
  }

  get vocabularySize(): number {
    return this.vectorizer.vocabularySize;
  }

  get smoothingAlpha(): number {
    return this.alpha;
  }

  fit(rows: DatasetRow[]): void {
    if (rows.length === 0) {
      throw new Error('Cannot train classifier on an empty dataset.');
    }

    const tokenizedDocs = rows.map((row) => tokenize(row.text).features);
    const vectors = this.vectorizer.fitTransform(tokenizedDocs);
    const vocabSize = this.vectorizer.vocabularySize;

    const classDocCounts = new Map<MoodLabel, number>();
    const classFeatureTotals = new Map<MoodLabel, Float64Array>();
    const classWeightSums = new Map<MoodLabel, number>();

    for (const label of this.classes) {
      classDocCounts.set(label, 0);
      classFeatureTotals.set(label, new Float64Array(vocabSize));
      classWeightSums.set(label, 0);
    }

    for (let i = 0; i < rows.length; i++) {
      const label = rows[i].mood;
      const vec = vectors[i];
      classDocCounts.set(label, (classDocCounts.get(label) ?? 0) + 1);
      const totals = classFeatureTotals.get(label)!;
      let sum = classWeightSums.get(label) ?? 0;

      for (const [termIdx, weight] of vec.weights.entries()) {
        totals[termIdx] += weight;
        sum += weight;
      }
      classWeightSums.set(label, sum);
    }

    this.logPriors = new Map();
    this.featureLogProb = new Map();

    const totalDocs = rows.length;
    for (const label of this.classes) {
      const docCount = classDocCounts.get(label) ?? 0;
      const prior = (docCount + 1) / (totalDocs + this.classes.length);
      this.logPriors.set(label, Math.log(prior));

      const totals = classFeatureTotals.get(label)!;
      const denominator =
        (classWeightSums.get(label) ?? 0) + this.alpha * vocabSize;
      const logProbs = new Float64Array(vocabSize);

      for (let t = 0; t < vocabSize; t++) {
        logProbs[t] = Math.log((totals[t] + this.alpha) / denominator);
      }
      this.featureLogProb.set(label, logProbs);
    }

    this.trained = true;
  }

  predict(rawText: string): PredictionResult {
    if (!this.trained) {
      throw new Error('Classifier must be trained before making predictions.');
    }

    const { displayTokens, stemToOriginal, features } = tokenize(rawText);
    const vec = this.vectorizer.transform(features);

    // Compute log-posterior scores: log P(c) + sum(w_t * log P(t | c))
    const logScores = new Map<MoodLabel, number>();
    let maxLogScore = -Infinity;

    for (const label of this.classes) {
      let score = this.logPriors.get(label) ?? 0;
      const logProbs = this.featureLogProb.get(label)!;

      for (const [termIdx, weight] of vec.weights.entries()) {
        // Scale L2-normalized TF-IDF vector by matched evidence count so
        // multi-cue sentences carry proportional Bayesian log-evidence
        const evidenceWeight = weight * Math.sqrt(Math.max(1, vec.matchedTokens));
        score += evidenceWeight * logProbs[termIdx];
      }

      logScores.set(label, score);
      if (score > maxLogScore) {
        maxLogScore = score;
      }
    }

    // Softmax using log-sum-exp for numerical stability
    let expSum = 0;
    const expScores = new Map<MoodLabel, number>();
    for (const label of this.classes) {
      const value = Math.exp((logScores.get(label) ?? 0) - maxLogScore);
      expScores.set(label, value);
      expSum += value;
    }

    const probabilities: MoodProbability[] = this.classes
      .map((label) => {
        const def = MOOD_DEFINITIONS[label];
        const probability =
          expSum > 0
            ? (expScores.get(label) ?? 0) / expSum
            : 1 / this.classes.length;
        return {
          mood: label,
          weather: def.weather,
          emoji: def.emoji,
          accentHex: def.accentHex,
          probability: Number(probability.toFixed(4)),
        };
      })
      .sort((a, b) => b.probability - a.probability);

    const top = probabilities[0];
    const predictedDef = MOOD_DEFINITIONS[top.mood];

    // Identify contributing features using log-likelihood advantage vs other classes
    const predictedLogProbs = this.featureLogProb.get(top.mood)!;
    const featureContributions: ContributingWord[] = [];

    for (const [termIdx, tfidfWeight] of vec.weights.entries()) {
      const term = this.vectorizer.getTermByIndex(termIdx);
      const targetLogP = predictedLogProbs[termIdx];
      let otherSum = 0;
      for (const other of this.classes) {
        if (other !== top.mood) {
          otherSum += this.featureLogProb.get(other)![termIdx];
        }
      }
      const meanOtherLogP = otherSum / (this.classes.length - 1);
      const score = tfidfWeight * (targetLogP - meanOtherLogP);
      if (score > 0.01) {
        const originals = stemToOriginal.get(term);
        const readableWord = originals
          ? term.includes('_')
            ? originals.join(' ')
            : originals[0]
          : term.replace(/_/g, ' ');

        featureContributions.push({
          word: readableWord,
          score: Number(score.toFixed(4)),
          tfidf: Number(tfidfWeight.toFixed(4)),
          isBigram: term.includes('_'),
        });
      }
    }

    featureContributions.sort((a, b) => b.score - a.score);
    const contributingWords = featureContributions.slice(0, 6);

    // Highlight matching single words in the user's original sentence
    const highlightSet = new Set<string>();
    for (const item of contributingWords) {
      for (const part of item.word.split(' ')) {
        if (part.length >= 2) {
          highlightSet.add(part.toLowerCase());
        }
      }
    }
    const highlightWords = Array.from(highlightSet);

    let explanation: string;
    if (vec.matchedTokens === 0) {
      explanation =
        'None of the key words in this sentence appeared in the training vocabulary, so the model relied on class prior probabilities. Try adding clearer emotional words.';
    } else if (contributingWords.length === 0) {
      explanation = `The vocabulary matched ${vec.matchedTokens} token(s), but the signals were fairly balanced across moods, placing ${top.mood} slightly ahead.`;
    } else {
      const topTerms = contributingWords
        .slice(0, 4)
        .map((c) => `"${c.word}"`)
        .join(', ');
      explanation = `Words that strongly shifted the Naive Bayes probability toward ${top.mood} (${predictedDef.weather}): ${topTerms}.`;
    }

    return {
      text: rawText.trim(),
      mood: top.mood,
      weather: predictedDef.weather,
      emoji: predictedDef.emoji,
      description: predictedDef.description,
      accentHex: predictedDef.accentHex,
      surfaceTint: predictedDef.surfaceTint,
      borderTint: predictedDef.borderTint,
      textAccent: predictedDef.textAccent,
      confidence: top.probability,
      explanation,
      contributingWords,
      highlightWords,
      probabilities,
      tokens: displayTokens,
      matchedTokenCount: vec.matchedTokens,
      unknownTokenCount: vec.unknownTokens,
    };
  }
}

export function evaluatePipeline(
  rows: DatasetRow[],
  testRatio = 0.2,
  seed = 42,
  alpha = 0.2,
): EvaluationReport {
  const { train, test } = stratifiedSplit(rows, testRatio, seed);
  const evalClassifier = new MoodWeatherClassifier(alpha);
  evalClassifier.fit(train);

  const labelIndex = new Map<MoodLabel, number>();
  MOOD_ORDER.forEach((label, idx) => labelIndex.set(label, idx));

  const matrix: number[][] = MOOD_ORDER.map(() =>
    new Array(MOOD_ORDER.length).fill(0),
  );

  let correctCount = 0;
  const testSamples: EvaluationReport['testSamples'] = [];

  for (const row of test) {
    const prediction = evalClassifier.predict(row.text);
    const actualIdx = labelIndex.get(row.mood)!;
    const predIdx = labelIndex.get(prediction.mood)!;
    matrix[actualIdx][predIdx] += 1;

    const isCorrect = prediction.mood === row.mood;
    if (isCorrect) correctCount += 1;

    testSamples.push({
      text: row.text,
      actual: row.mood,
      predicted: prediction.mood,
      confidence: prediction.confidence,
      source: row.source,
      correct: isCorrect,
    });
  }

  const perClass: ClassMetrics[] = MOOD_ORDER.map((mood, idx) => {
    const tp = matrix[idx][idx];
    let predictedTotal = 0;
    let actualTotal = 0;
    for (let k = 0; k < MOOD_ORDER.length; k++) {
      predictedTotal += matrix[k][idx];
      actualTotal += matrix[idx][k];
    }

    const precision = predictedTotal > 0 ? tp / predictedTotal : 0;
    const recall = actualTotal > 0 ? tp / actualTotal : 0;
    const f1 =
      precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    return {
      mood,
      weather: MOOD_DEFINITIONS[mood].weather,
      precision: Number(precision.toFixed(4)),
      recall: Number(recall.toFixed(4)),
      f1: Number(f1.toFixed(4)),
      support: actualTotal,
    };
  });

  const k = perClass.length;
  const macroPrecision = perClass.reduce((s, c) => s + c.precision, 0) / k;
  const macroRecall = perClass.reduce((s, c) => s + c.recall, 0) / k;
  const macroF1 = perClass.reduce((s, c) => s + c.f1, 0) / k;

  const totalSupport = Math.max(1, test.length);
  const weightedPrecision =
    perClass.reduce((s, c) => s + c.precision * c.support, 0) / totalSupport;
  const weightedRecall =
    perClass.reduce((s, c) => s + c.recall * c.support, 0) / totalSupport;
  const weightedF1 =
    perClass.reduce((s, c) => s + c.f1 * c.support, 0) / totalSupport;

  return {
    trainSize: train.length,
    testSize: test.length,
    testRatio,
    randomSeed: seed,
    accuracy: Number((correctCount / totalSupport).toFixed(4)),
    macroPrecision: Number(macroPrecision.toFixed(4)),
    macroRecall: Number(macroRecall.toFixed(4)),
    macroF1: Number(macroF1.toFixed(4)),
    weightedPrecision: Number(weightedPrecision.toFixed(4)),
    weightedRecall: Number(weightedRecall.toFixed(4)),
    weightedF1: Number(weightedF1.toFixed(4)),
    perClass,
    confusionMatrix: matrix,
    labels: [...MOOD_ORDER],
    testSamples,
  };
}

export interface ModelBundle {
  classifier: MoodWeatherClassifier;
  datasetSummary: DatasetSummary;
  evaluation: EvaluationReport;
}

export function initializeModel(
  csvPath = path.resolve(process.cwd(), 'server/data/train.csv'),
  alpha = 0.2,
): ModelBundle {
  const rows = loadDataset(csvPath);

  // Step 1: Honest held-out evaluation using stratified 80/20 split
  const evaluation = evaluatePipeline(rows, 0.2, 42, alpha);

  // Step 2: Fit final serving classifier on 100% of the labelled dataset
  const classifier = new MoodWeatherClassifier(alpha);
  classifier.fit(rows);

  let coreSamples = 0;
  let studentSamples = 0;
  const distributionMap = new Map<
    MoodLabel,
    { total: number; core: number; student: number }
  >();

  for (const label of MOOD_ORDER) {
    distributionMap.set(label, { total: 0, core: 0, student: 0 });
  }

  for (const row of rows) {
    const entry = distributionMap.get(row.mood)!;
    entry.total += 1;
    if (row.source === 'student') {
      studentSamples += 1;
      entry.student += 1;
    } else {
      coreSamples += 1;
      entry.core += 1;
    }
  }

  const datasetSummary: DatasetSummary = {
    totalSamples: rows.length,
    coreSamples,
    studentSamples,
    vocabularySize: classifier.vocabularySize,
    alpha: classifier.smoothingAlpha,
    classDistribution: MOOD_ORDER.map((mood) => {
      const def = MOOD_DEFINITIONS[mood];
      const counts = distributionMap.get(mood)!;
      return {
        mood,
        weather: def.weather,
        emoji: def.emoji,
        total: counts.total,
        core: counts.core,
        student: counts.student,
      };
    }),
  };

  return { classifier, datasetSummary, evaluation };
}
