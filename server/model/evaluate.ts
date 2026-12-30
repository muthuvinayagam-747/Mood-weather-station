import path from 'node:path';
import { evaluatePipeline, loadDataset } from './classifier.ts';

const csvPath = path.resolve(process.cwd(), 'server/data/train.csv');
const rows = loadDataset(csvPath);
const coreCount = rows.filter((r) => r.source === 'core').length;
const studentCount = rows.filter((r) => r.source === 'student').length;

console.log('=== Mood Weather Station: Model Evaluation ===');
console.log(
  `Dataset: ${rows.length} total sentences (${coreCount} core + ${studentCount} student)`,
);

const report = evaluatePipeline(rows, 0.2, 42, 0.2);

console.log(
  `Split: Stratified 80/20 (Train: ${report.trainSize}, Test: ${report.testSize}, Seed: ${report.randomSeed})`,
);
console.log(`Accuracy:           ${(report.accuracy * 100).toFixed(2)}%`);
console.log(`Macro Precision:    ${(report.macroPrecision * 100).toFixed(2)}%`);
console.log(`Macro Recall:       ${(report.macroRecall * 100).toFixed(2)}%`);
console.log(`Macro F1-Score:     ${(report.macroF1 * 100).toFixed(2)}%`);
console.log(`Weighted F1-Score:  ${(report.weightedF1 * 100).toFixed(2)}%`);
console.log('\nPer-Class Metrics (Held-Out Test Set):');
console.log('Mood        Weather          Precision   Recall      F1-Score    Support');
for (const c of report.perClass) {
  console.log(
    `${c.mood.padEnd(11)} ${c.weather.padEnd(16)} ${(c.precision * 100)
      .toFixed(1)
      .padStart(6)}%    ${(c.recall * 100).toFixed(1).padStart(6)}%    ${(
      c.f1 * 100
    )
      .toFixed(1)
      .padStart(6)}%    ${String(c.support).padStart(4)}`,
  );
}

console.log('\nMisclassified Held-Out Test Examples:');
const wrong = report.testSamples.filter((s) => !s.correct);
if (wrong.length === 0) {
  console.log('  None!');
} else {
  for (const s of wrong) {
    console.log(
      `  [${s.source}] Actual: ${s.actual} | Predicted: ${s.predicted} (${(
        s.confidence * 100
      ).toFixed(1)}%) -> "${s.text}"`,
    );
  }
}
