import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { HistoryPanel } from './components/HistoryPanel';
import { ModelInfoSection } from './components/ModelInfoSection';
import { MoodAtlas } from './components/MoodAtlas';
import { MoodInputCard } from './components/MoodInputCard';
import { ResultDisplay } from './components/ResultDisplay';
import { EXAMPLE_SENTENCES } from './data/moods';
import type { HistoryEntry, ModelInfoResponse, PredictionResult } from './types';

const HISTORY_STORAGE_KEY = 'mood-weather-station-history-v1';
const HERO_SKY_IMAGE = '/src/assets/images/sky_atmosphere_hero_1798607461590.jpg';

function loadInitialHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [sentence, setSentence] = useState('');
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadInitialHistory());
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [modelInfoError, setModelInfoError] = useState<string | null>(null);
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [exampleIndex, setExampleIndex] = useState(0);

  // Save session history to localStorage whenever it changes
  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota issues in private browsing modes
    }
  }, [history]);

  // Fetch dataset summary and held-out evaluation metrics from Express backend
  useEffect(() => {
    let active = true;
    fetch('/api/model-info')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as ModelInfoResponse;
      })
      .then((data) => {
        if (active) setModelInfo(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setModelInfoError(
            err instanceof Error ? err.message : 'Could not fetch model details.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const runAnalysis = useCallback(async (textToAnalyze: string) => {
    const trimmed = textToAnalyze.trim();

    if (!trimmed) {
      setError('Please enter a sentence before analyzing its mood.');
      return;
    }

    if (trimmed.length > 500) {
      setError('Sentence is too long. Please keep your input under 500 characters.');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });

      const payload = (await response.json()) as PredictionResult & { error?: string };

      if (!response.ok) {
        setError(payload.error ?? `Analysis failed (HTTP ${response.status}).`);
        return;
      }

      setResult(payload);

      const entry: HistoryEntry = {
        ...payload,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setHistory((prev) => [entry, ...prev].slice(0, 20));
    } catch {
      setError(
        'Could not reach the Mood Weather Station API. Please verify the backend server is running and try again.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleAnalyze = () => {
    void runAnalysis(sentence);
  };

  const handleClear = () => {
    setSentence('');
    setError(null);
    setResult(null);
  };

  const handleSelectExample = (text: string) => {
    setSentence(text);
    setError(null);
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth' });
    void runAnalysis(text);
  };

  const handleTryExampleHeader = () => {
    const sample = EXAMPLE_SENTENCES[exampleIndex % EXAMPLE_SENTENCES.length];
    setExampleIndex((prev) => prev + 1);
    handleSelectExample(sample.text);
  };

  const handleReloadHistoryEntry = (entry: HistoryEntry) => {
    setSentence(entry.text);
    setError(null);
    setResult(entry);
    document.getElementById('analyzer')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#edf3fd] via-[#f5f7fc] to-[#f2effb] text-slate-900">
      <Header onTryExample={handleTryExampleHeader} />

      <main>
        {/* Hero & Interactive Analyzer Stage */}
        <section id="analyzer" className="relative scroll-mt-16 overflow-hidden">
          {/* Atmospheric sky backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[440px] sm:h-[480px] overflow-hidden"
          >
            {!heroImageFailed ? (
              <img
                src={HERO_SKY_IMAGE}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setHeroImageFailed(true)}
                className="h-full w-full object-cover object-center opacity-70"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-sky-100 via-blue-50 to-violet-100" />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-[#f2f6fd]/60 to-[#f5f7fc]" />
          </div>

          <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h1
                style={{ textWrap: 'balance' }}
                className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]"
              >
                Discover the weather inside your words.
              </h1>
              <p className="mt-3.5 text-base sm:text-lg leading-relaxed text-slate-600">
                Enter an ordinary English sentence to classify its emotional mood using a trained TF-IDF and Multinomial Naive Bayes model.
              </p>
            </div>

            {/* Balanced two-column interactive workbench */}
            <div className="mt-9 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <MoodInputCard
                sentence={sentence}
                isLoading={isLoading}
                onSentenceChange={setSentence}
                onAnalyze={handleAnalyze}
                onClear={handleClear}
                onSelectExample={handleSelectExample}
              />
              <ResultDisplay
                result={result}
                isLoading={isLoading}
                error={error}
                onDismissError={() => setError(null)}
              />
            </div>
          </div>
        </section>

        {/* Secondary Sections */}
        <div className="mx-auto max-w-6xl space-y-12 px-4 pb-16 pt-4 sm:px-6 lg:px-8">
          <MoodAtlas
            activeMood={result?.mood ?? null}
            onSelectMoodSample={handleSelectExample}
          />
          <HistoryPanel
            history={history}
            onSelectEntry={handleReloadHistoryEntry}
            onClearHistory={handleClearHistory}
          />
          <ModelInfoSection modelInfo={modelInfo} error={modelInfoError} />
        </div>
      </main>

      <footer className="border-t border-slate-200/75 bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
          <p className="font-medium text-slate-700">Mood Weather Station</p>
          <p>
            TF-IDF &amp; Multinomial Naive Bayes · Academic Machine Learning Project
          </p>
        </div>
      </footer>
    </div>
  );
}
