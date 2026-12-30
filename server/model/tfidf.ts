/**
 * Pure TypeScript TF-IDF Feature Extractor.
 * Builds vocabulary and smooth inverse document frequency (IDF) from training
 * documents only, preventing any data leakage from evaluation or test sets.
 */

export interface SparseVector {
  /** Maps vocabulary term index -> TF-IDF weight */
  weights: Map<number, number>;
  /** Number of input tokens that matched the learned vocabulary */
  matchedTokens: number;
  /** Number of input tokens not found in the learned vocabulary */
  unknownTokens: number;
}

export class TfidfVectorizer {
  private vocabulary: Map<string, number> = new Map();
  private idfWeights: Float64Array = new Float64Array(0);
  private indexToTerm: string[] = [];
  private documentCount = 0;

  get vocabularySize(): number {
    return this.indexToTerm.length;
  }

  getTermByIndex(idx: number): string {
    return this.indexToTerm[idx];
  }

  getIdf(term: string): number {
    const idx = this.vocabulary.get(term);
    if (idx === undefined) return 0;
    return this.idfWeights[idx];
  }

  /**
   * Fits vocabulary and IDF weights strictly on the provided training documents.
   * Uses smooth IDF: idf(t) = ln((1 + N) / (1 + df(t))) + 1
   */
  fit(documents: string[][]): void {
    this.vocabulary = new Map();
    this.indexToTerm = [];
    this.documentCount = documents.length;

    const docFrequency: number[] = [];

    for (const tokens of documents) {
      const seenInDoc = new Set<string>();
      for (const token of tokens) {
        let idx = this.vocabulary.get(token);
        if (idx === undefined) {
          idx = this.indexToTerm.length;
          this.vocabulary.set(token, idx);
          this.indexToTerm.push(token);
          docFrequency.push(0);
        }
        if (!seenInDoc.has(token)) {
          seenInDoc.add(token);
          docFrequency[idx] += 1;
        }
      }
    }

    this.idfWeights = new Float64Array(this.indexToTerm.length);
    for (let i = 0; i < this.indexToTerm.length; i++) {
      this.idfWeights[i] =
        Math.log((1 + this.documentCount) / (1 + docFrequency[i])) + 1;
    }
  }

  /**
   * Transforms a tokenized document into an L2-normalized TF-IDF sparse vector.
   * Uses sublinear TF scaling: 1 + ln(tf) to damp repeated words in long sentences.
   */
  transform(tokens: string[]): SparseVector {
    const termCounts = new Map<number, number>();
    let matchedTokens = 0;
    let unknownTokens = 0;

    for (const token of tokens) {
      const idx = this.vocabulary.get(token);
      if (idx === undefined) {
        unknownTokens += 1;
        continue;
      }
      matchedTokens += 1;
      termCounts.set(idx, (termCounts.get(idx) ?? 0) + 1);
    }

    const weights = new Map<number, number>();
    let normSquared = 0;

    for (const [idx, count] of termCounts.entries()) {
      const tf = 1 + Math.log(count);
      const tfidf = tf * this.idfWeights[idx];
      weights.set(idx, tfidf);
      normSquared += tfidf * tfidf;
    }

    const norm = Math.sqrt(normSquared);
    if (norm > 0) {
      for (const [idx, value] of weights.entries()) {
        weights.set(idx, value / norm);
      }
    }

    return { weights, matchedTokens, unknownTokens };
  }

  fitTransform(documents: string[][]): SparseVector[] {
    this.fit(documents);
    return documents.map((doc) => this.transform(doc));
  }
}
