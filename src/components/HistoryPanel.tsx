import { Clock, Trash2 } from 'lucide-react';
import type { HistoryEntry } from '../types';

interface HistoryPanelProps {
  history: HistoryEntry[];
  onSelectEntry: (entry: HistoryEntry) => void;
  onClearHistory: () => void;
}

export function HistoryPanel({
  history,
  onSelectEntry,
  onClearHistory,
}: HistoryPanelProps) {
  return (
    <section
      id="history"
      className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white/95 p-6 sm:p-7 shadow-[0_8px_24px_rgba(15,23,42,0.04)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Session Analysis History
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {history.length === 0
              ? 'Your recent predictions for this session will appear here.'
              : `${history.length} ${history.length === 1 ? 'sentence' : 'sentences'} analyzed in this session.`}
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <Clock className="h-7 w-7 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-600">No predictions yet</p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Analyze a sentence above to build a comparison log of moods and confidence scores.
          </p>
        </div>
      ) : (
        <div className="mt-2 divide-y divide-slate-100">
          {history.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onSelectEntry(entry)}
              className="flex w-full flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-3.5 px-2 text-left transition-colors hover:bg-blue-50/50 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="text-2xl leading-none shrink-0 pt-0.5" aria-hidden="true">
                  {entry.emoji}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    “{entry.text}”
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    <span className="font-semibold" style={{ color: entry.textAccent }}>
                      {entry.mood}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{entry.weather}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">{entry.timestamp}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 pl-9 sm:pl-0 shrink-0">
                <span
                  style={{ color: entry.textAccent }}
                  className="font-mono text-sm font-semibold tabular-nums"
                >
                  {(entry.confidence * 100).toFixed(1)}%
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
