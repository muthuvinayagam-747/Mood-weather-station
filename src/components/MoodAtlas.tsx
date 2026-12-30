import { EXAMPLE_SENTENCES, MOOD_LIST } from '../data/moods';
import type { MoodLabel } from '../types';

interface MoodAtlasProps {
  activeMood: MoodLabel | null;
  onSelectMoodSample: (text: string) => void;
}

export function MoodAtlas({ activeMood, onSelectMoodSample }: MoodAtlasProps) {
  return (
    <section id="mood-guide" className="scroll-mt-24">
      <div className="mb-6 max-w-2xl">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Seven Moods, Seven Weather Conditions
        </h2>
        <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-600">
          Every sentence is mapped by our Multinomial Naive Bayes classifier into one of seven emotional weather states. Click any mood to test a sample sentence.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {MOOD_LIST.map((item) => {
          const isActive = activeMood === item.mood;
          const matchingExample = EXAMPLE_SENTENCES.find(
            (ex) => ex.label === item.mood,
          );

          return (
            <button
              key={item.mood}
              type="button"
              onClick={() => {
                if (matchingExample) onSelectMoodSample(matchingExample.text);
              }}
              style={{
                backgroundColor: item.surfaceTint,
                borderColor: isActive ? item.accentHex : item.borderTint,
              }}
              className={`group flex h-full flex-col justify-between rounded-xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer ${
                isActive ? 'ring-2 ring-offset-1 ring-blue-500/40 shadow-sm' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {item.mood}
                    </h3>
                    <p
                      style={{ color: item.textAccent }}
                      className="text-xs font-semibold"
                    >
                      {item.weather}
                    </p>
                  </div>
                  <span className="text-3xl leading-none" aria-hidden="true">
                    {item.emoji}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
              <span
                style={{ color: item.textAccent }}
                className="mt-4 text-xs font-medium opacity-80 transition-opacity group-hover:opacity-100"
              >
                Try sample sentence →
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
