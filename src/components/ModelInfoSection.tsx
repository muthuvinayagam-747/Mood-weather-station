import { useState } from 'react';
import type { ModelInfoResponse } from '../types';

interface ModelInfoSectionProps {
  modelInfo: ModelInfoResponse | null;
  error: string | null;
}

export function ModelInfoSection({ modelInfo, error }: ModelInfoSectionProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'metrics' | 'matrix'>('overview');

  return (
    <section
      id="model-info"
      className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white/95 p-6 sm:p-8 shadow-[0_8px_24px_rgba(15,23,42,0.04)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            How the Model Works
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Predictions are computed live on the Express backend using a pure TypeScript text classification pipeline—no external LLM APIs or hardcoded rules.
          </p>
        </div>

        {/* Interactive segmented tab control */}
        <div
          role="tablist"
          aria-label="Model details views"
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 shrink-0"
        >
          {[
            { id: 'overview', label: 'Pipeline' },
            { id: 'metrics', label: 'Test Metrics' },
            { id: 'matrix', label: 'Confusion Matrix' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as 'overview' | 'metrics' | 'matrix')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="mt-4 text-sm text-amber-800">
          Model evaluation details are currently unavailable: {error}
        </p>
      )}

      {!modelInfo && !error && (
        <p className="mt-6 text-sm text-slate-500">Loading model metrics from backend...</p>
      )}

      {modelInfo && activeTab === 'overview' && (
        <div className="mt-6 space-y-6">
          {/* 4-step ML workflow */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01. Preprocessing',
                detail:
                  'Converts text to lowercase, expands contractions, removes punctuation, drops noise stopwords while keeping negations, and applies emotion-aware stemming.',
              },
              {
                step: '02. TF-IDF Extraction',
                detail:
                  'Builds a vocabulary from training sentences only, weighting terms using sublinear term frequency, smooth IDF, and L2 vector normalization.',
              },
              {
                step: '03. Multinomial NB',
                detail: `Trains class priors and Laplace-smoothed word log-likelihoods (α = ${modelInfo.dataset.alpha}) across all seven emotional weather categories.`,
              },
              {
                step: '04. Evaluation Split',
                detail: `Validates strictly on a held-out ${modelInfo.evaluation.testSize}-sentence stratified test split (${Math.round(modelInfo.evaluation.testRatio * 100)}%) with zero training overlap.`,
              },
            ].map((stage) => (
              <div key={stage.step} className="space-y-2">
                <h3 className="text-sm font-semibold text-blue-700">{stage.step}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{stage.detail}</p>
              </div>
            ))}
          </div>

          {/* Dataset & Held-out Summary Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-slate-100 pt-6">
            <div>
              <p className="text-xs font-medium text-slate-500">Training dataset</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {modelInfo.dataset.totalSamples}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {modelInfo.dataset.coreSamples} core · {modelInfo.dataset.studentSamples} student
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Vocabulary size</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {modelInfo.dataset.vocabularySize}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Learned stems &amp; bigrams</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Held-out accuracy</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-700">
                {(modelInfo.evaluation.accuracy * 100).toFixed(1)}%
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {modelInfo.evaluation.testSize} unseen test rows
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Macro F1-score</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-violet-700">
                {(modelInfo.evaluation.macroF1 * 100).toFixed(1)}%
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Seed {modelInfo.evaluation.randomSeed} · 80/20 split
              </p>
            </div>
          </div>
        </div>
      )}

      {modelInfo && activeTab === 'metrics' && (
        <div className="mt-6 space-y-4">
          <p className="text-xs text-slate-500">
            Measured strictly on the stratified held-out test set ({modelInfo.evaluation.trainSize} train / {modelInfo.evaluation.testSize} test rows, never evaluated on training examples).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Mood</th>
                  <th className="py-2.5 pr-4">Weather</th>
                  <th className="py-2.5 px-3 text-right">Precision</th>
                  <th className="py-2.5 px-3 text-right">Recall</th>
                  <th className="py-2.5 px-3 text-right">F1-Score</th>
                  <th className="py-2.5 pl-3 text-right">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modelInfo.evaluation.perClass.map((row) => (
                  <tr key={row.mood} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">{row.mood}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{row.weather}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                      {(row.precision * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                      {(row.recall * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-blue-700">
                      {(row.f1 * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-500">
                      {row.support}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 font-semibold text-slate-900">
                  <td className="py-3 pr-4" colSpan={2}>
                    Macro Average
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {(modelInfo.evaluation.macroPrecision * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {(modelInfo.evaluation.macroRecall * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-violet-700">
                    {(modelInfo.evaluation.macroF1 * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 pl-3 text-right font-mono tabular-nums text-slate-600">
                    {modelInfo.evaluation.testSize}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {modelInfo && activeTab === 'matrix' && (
        <div className="mt-6 space-y-4">
          <p className="text-xs text-slate-500">
            Rows show the actual mood label; columns show the model&apos;s predicted mood on the {modelInfo.evaluation.testSize}-sentence held-out test set. Diagonal cells indicate correct predictions.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-xs">
              <thead>
                <tr>
                  <th className="py-2 pr-3 text-left font-medium text-slate-500">
                    Actual \ Pred
                  </th>
                  {modelInfo.evaluation.labels.map((label) => (
                    <th
                      key={label}
                      className="px-2 py-2 text-center font-semibold text-slate-700"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {modelInfo.evaluation.confusionMatrix.map((row, rowIdx) => {
                  const rowLabel = modelInfo.evaluation.labels[rowIdx];
                  return (
                    <tr key={rowLabel}>
                      <td className="py-2 pr-3 font-semibold text-slate-800 whitespace-nowrap">
                        {rowLabel}
                      </td>
                      {row.map((value, colIdx) => {
                        const isDiagonal = rowIdx === colIdx;
                        const bgClass =
                          value === 0
                            ? 'bg-slate-50 text-slate-300'
                            : isDiagonal
                              ? 'bg-blue-600 text-white font-semibold'
                              : 'bg-violet-100 text-violet-900 font-medium';
                        return (
                          <td
                            key={`${rowLabel}-${colIdx}`}
                            className="p-1 text-center"
                          >
                            <div
                              className={`flex h-9 items-center justify-center rounded-md font-mono tabular-nums ${bgClass}`}
                            >
                              {value}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
