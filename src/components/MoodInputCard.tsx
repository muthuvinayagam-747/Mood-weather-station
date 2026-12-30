import type { KeyboardEvent } from 'react';
import { CloudLightning, Loader2, RotateCcw, Send } from 'lucide-react';
import { EXAMPLE_SENTENCES } from '../data/moods';

const MAX_LENGTH = 500;

interface MoodInputCardProps {
  sentence: string;
  isLoading: boolean;
  onSentenceChange: (value: string) => void;
  onAnalyze: () => void;
  onClear: () => void;
  onSelectExample: (text: string) => void;
}

export function MoodInputCard({
  sentence,
  isLoading,
  onSentenceChange,
  onAnalyze,
  onClear,
  onSelectExample,
}: MoodInputCardProps) {
  const remaining = MAX_LENGTH - sentence.length;
  const isOverLimit = sentence.length > MAX_LENGTH;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!isLoading) onAnalyze();
    }
  };

  return (
    <section
      aria-labelledby="input-heading"
      className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white/95 p-6 sm:p-7 shadow-[0_8px_30px_rgba(37,99,235,0.06)] backdrop-blur-sm"
    >
      <div>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2
            id="input-heading"
            className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900"
          >
            How are you feeling today?
          </h2>
          <span
            className={`font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${
              isOverLimit
                ? 'font-medium text-red-600'
                : remaining < 60
                  ? 'text-amber-700'
                  : 'text-slate-500'
            }`}
          >
            {sentence.length}/{MAX_LENGTH}
          </span>
        </div>

        <label htmlFor="mood-sentence-input" className="sr-only">
          Enter an English sentence to analyze its emotional mood
        </label>
        <textarea
          id="mood-sentence-input"
          value={sentence}
          onChange={(e) => onSentenceChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={4}
          placeholder="Type your sentence here..."
          disabled={isLoading}
          className={`w-full resize-none rounded-xl border bg-slate-50/70 px-4 py-3.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
            isOverLimit
              ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
              : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100'
          }`}
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onAnalyze}
              disabled={isLoading}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:from-blue-700 hover:to-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-65 cursor-pointer whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Analyze Mood</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClear}
              disabled={isLoading || (!sentence && true)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Clear</span>
            </button>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-500">
            <CloudLightning className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Press Ctrl+Enter to analyze</span>
          </span>
        </div>
      </div>

      {/* Example sentence buttons */}
      <div className="mt-6 border-t border-slate-100 pt-5">
        <p className="mb-3 text-xs font-medium text-slate-500">
          Try an example sentence
        </p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_SENTENCES.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => onSelectExample(example.text)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50/75 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50 cursor-pointer"
            >
              <span aria-hidden="true">{example.emoji}</span>
              <span>{example.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
