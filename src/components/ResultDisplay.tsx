import { AlertCircle, CloudSun } from 'lucide-react';
import type { PredictionResult } from '../types';

interface ResultDisplayProps {
  result: PredictionResult | null;
  isLoading: boolean;
  error: string | null;
  onDismissError: () => void;
}

/**
 * Renders the user's original sentence with contributing words gently highlighted
 * so users can immediately see what steered the Naive Bayes classifier.
 */
function HighlightedSentence({
  text,
  highlightWords,
  accentHex,
}: {
  text: string;
  highlightWords: string[];
  accentHex: string;
}) {
  if (highlightWords.length === 0) {
    return <p className="text-base leading-relaxed text-slate-700">“{text}”</p>;
  }

  const normalizedSet = new Set(highlightWords.map((w) => w.toLowerCase()));
  // Split preserving whitespace and punctuation tokens
  const parts = text.split(/(\b[a-zA-Z]+\b)/g);

  return (
    <p className="text-base leading-relaxed text-slate-800">
      <span aria-hidden="true" className="text-slate-400">“</span>
      {parts.map((part, idx) => {
        const isMatch = /^[a-zA-Z]+$/.test(part) && normalizedSet.has(part.toLowerCase());
        if (!isMatch) {
          return <span key={idx}>{part}</span>;
        }
        return (
          <mark
            key={idx}
            style={{
              backgroundColor: `${accentHex}1F`,
              color: '#0F172A',
              borderBottom: `2px solid ${accentHex}`,
            }}
            className="rounded-sm px-1 py-0.5 font-semibold"
          >
            {part}
          </mark>
        );
      })}
      <span aria-hidden="true" className="text-slate-400">”</span>
    </p>
  );
}

export function ResultDisplay({
  result,
  isLoading,
  error,
  onDismissError,
}: ResultDisplayProps) {
  // Error state
  if (error && !isLoading) {
    return (
      <section
        aria-live="assertive"
        className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/75 p-8 text-center"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-red-600">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-red-900">Unable to analyze sentence</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-red-800">{error}</p>
        <button
          type="button"
          onClick={onDismissError}
          className="mt-5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 cursor-pointer"
        >
          Dismiss
        </button>
      </section>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <section
        aria-live="polite"
        aria-busy="true"
        className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-blue-200/80 bg-white/95 p-8 text-center shadow-[0_8px_30px_rgba(37,99,235,0.06)]"
      >
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-violet-100 text-3xl animate-scan-pulse">
          <span aria-hidden="true">🌤️</span>
        </div>
        <h3 className="text-lg font-semibold text-slate-900">Reading your weather signal...</h3>
        <p className="mt-2 max-w-sm text-sm text-slate-600">
          Tokenizing words, computing TF-IDF weights, and scoring Naive Bayes probabilities across seven moods.
        </p>
        <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-blue-500 to-violet-500 animate-scan-pulse" />
        </div>
      </section>
    );
  }

  // Empty initial state
  if (!result) {
    return (
      <section
        aria-live="polite"
        className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 bg-white/75 p-8 text-center backdrop-blur-sm"
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 animate-gentle-drift">
          <CloudSun className="h-7 w-7" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900">Ready for your forecast</h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
          Enter any English sentence on the left or pick an example to see its predicted mood, weather condition, and confidence score.
        </p>
      </section>
    );
  }

  const confidencePercent = (result.confidence * 100).toFixed(1);
  const maxContribution = Math.max(
    0.01,
    ...result.contributingWords.map((w) => w.score),
  );

  return (
    <section
      aria-live="polite"
      style={{
        backgroundColor: result.surfaceTint,
        borderColor: result.borderTint,
      }}
      className="animate-weather-in rounded-2xl border p-6 sm:p-7 shadow-[0_10px_32px_rgba(15,23,42,0.06)] transition-colors duration-300"
    >
      {/* Top headline: Emoji + Predicted Mood + Weather + Confidence */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-white/85 text-4xl sm:text-5xl shadow-sm animate-gentle-drift"
            aria-hidden="true"
          >
            {result.emoji}
          </div>
          <div>
            <p
              style={{ color: result.textAccent }}
              className="text-xs font-semibold tracking-wide"
            >
              Predicted Forecast
            </p>
            <h2 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {result.mood}
            </h2>
            <p className="mt-0.5 text-sm font-medium text-slate-700">
              {result.weather} Weather
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-slate-500">Model confidence</p>
          <p
            style={{ color: result.textAccent }}
            className="mt-0.5 font-mono text-2xl sm:text-3xl font-semibold tabular-nums"
          >
            {confidencePercent}%
          </p>
        </div>
      </div>

      {/* Confidence progress bar */}
      <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/85">
        <div
          style={{
            width: `${Math.max(2, Math.round(result.confidence * 100))}%`,
            backgroundColor: result.accentHex,
          }}
          className="h-full rounded-full transition-all duration-500 ease-out"
        />
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-700">
        {result.description}
      </p>

      {/* Highlighted sentence */}
      <div className="mt-5 border-t border-slate-900/10 pt-5">
        <p className="mb-2 text-xs font-medium text-slate-500">
          Analyzed sentence with contributing terms
        </p>
        <HighlightedSentence
          text={result.text}
          highlightWords={result.highlightWords}
          accentHex={result.accentHex}
        />
        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
          {result.explanation}
        </p>
      </div>

      {/* Contributing words breakdown */}
      {result.contributingWords.length > 0 && (
        <div className="mt-5 border-t border-slate-900/10 pt-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-700">
              Key contributing words
            </h3>
            <span className="text-xs text-slate-500">
              TF-IDF × log-likelihood shift
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {result.contributingWords.map((item) => {
              const barWidth = Math.max(8, (item.score / maxContribution) * 100);
              return (
                <div key={item.word} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{item.word}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      +{item.score.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                    <div
                      style={{
                        width: `${barWidth}%`,
                        backgroundColor: result.accentHex,
                      }}
                      className="h-full rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full 7-class probability distribution */}
      <div className="mt-5 border-t border-slate-900/10 pt-5">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-700">
            Class probability distribution
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {result.matchedTokenCount} matched · {result.unknownTokenCount} unseen
          </span>
        </div>
        <div className="space-y-2">
          {result.probabilities.map((entry) => {
            const pct = (entry.probability * 100).toFixed(1);
            const isTop = entry.mood === result.mood;
            return (
              <div key={entry.mood} className="grid grid-cols-[112px_1fr_48px] items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5 truncate">
                  <span aria-hidden="true">{entry.emoji}</span>
                  <span
                    className={
                      isTop ? 'font-semibold text-slate-900' : 'text-slate-600'
                    }
                  >
                    {entry.mood}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/80">
                  <div
                    style={{
                      width: `${Math.max(entry.probability > 0.005 ? 2 : 0, entry.probability * 100)}%`,
                      backgroundColor: isTop ? entry.accentHex : '#94A3B8',
                      opacity: isTop ? 1 : 0.65,
                    }}
                    className="h-full rounded-full transition-all duration-500 ease-out"
                  />
                </div>
                <span
                  className={`text-right font-mono tabular-nums ${
                    isTop ? 'font-semibold text-slate-900' : 'text-slate-500'
                  }`}
                >
                  {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
