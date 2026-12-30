import type { MoodDefinition, MoodLabel } from '../types';

export interface ExampleSentence {
  label: MoodLabel;
  weather: string;
  emoji: string;
  text: string;
}

export const MOOD_LIST: MoodDefinition[] = [
  {
    mood: 'Happy',
    weather: 'Sunny',
    emoji: '☀️',
    description:
      'Warm, cheerful energy radiating through your words like a clear sunlit afternoon.',
    accentHex: '#D97706',
    surfaceTint: '#FFFBEB',
    borderTint: '#FDE68A',
    textAccent: '#92400E',
  },
  {
    mood: 'Sad',
    weather: 'Rainy',
    emoji: '🌧️',
    description:
      'Reflective and heavy-hearted tones, similar to steady rain against a quiet window.',
    accentHex: '#2563EB',
    surfaceTint: '#EFF6FF',
    borderTint: '#BFDBFE',
    textAccent: '#1E40AF',
  },
  {
    mood: 'Angry',
    weather: 'Thunderstorm',
    emoji: '⛈️',
    description:
      'Sharp frustration and intense tension building like rolling thunderheads.',
    accentHex: '#DC2626',
    surfaceTint: '#FEF2F2',
    borderTint: '#FECACA',
    textAccent: '#991B1B',
  },
  {
    mood: 'Excited',
    weather: 'Bright Sunny',
    emoji: '🌈',
    description:
      'High-spirited enthusiasm and anticipation bursting forward like sunlight after rain.',
    accentHex: '#7C3AED',
    surfaceTint: '#F5F3FF',
    borderTint: '#DDD6FE',
    textAccent: '#5B21B6',
  },
  {
    mood: 'Calm',
    weather: 'Partly Cloudy',
    emoji: '🌤️',
    description:
      'Balanced, peaceful clarity with unhurried phrasing like a soft breezy sky.',
    accentHex: '#0284C7',
    surfaceTint: '#F0F9FF',
    borderTint: '#BAE6FD',
    textAccent: '#075985',
  },
  {
    mood: 'Bored',
    weather: 'Foggy',
    emoji: '🌫️',
    description:
      'Low energy and unengaged detachment drifting softly like thick morning haze.',
    accentHex: '#475569',
    surfaceTint: '#F8FAFC',
    borderTint: '#CBD5E1',
    textAccent: '#334155',
  },
  {
    mood: 'Fearful',
    weather: 'Stormy',
    emoji: '🌩️',
    description:
      'Apprehension, worry, and uneasy uncertainty stirring like approaching storm winds.',
    accentHex: '#4F46E5',
    surfaceTint: '#EEF2FF',
    borderTint: '#C7D2FE',
    textAccent: '#3730A3',
  },
];

// Fresh example sentences distinct from training rows to demonstrate real generalization
export const EXAMPLE_SENTENCES: ExampleSentence[] = [
  {
    label: 'Excited',
    weather: 'Bright Sunny',
    emoji: '🌈',
    text: 'I finally achieved my dream!',
  },
  {
    label: 'Happy',
    weather: 'Sunny',
    emoji: '☀️',
    text: 'Walking under clear skies with cheerful music made me smile today.',
  },
  {
    label: 'Calm',
    weather: 'Partly Cloudy',
    emoji: '🌤️',
    text: 'Drinking warm tea during a quiet sunrise keeps my mind peaceful.',
  },
  {
    label: 'Sad',
    weather: 'Rainy',
    emoji: '🌧️',
    text: 'I feel lonely and disappointed after saying goodbye at the station.',
  },
  {
    label: 'Angry',
    weather: 'Thunderstorm',
    emoji: '⛈️',
    text: 'I am furious that someone ignored the deadline and made unfair excuses.',
  },
  {
    label: 'Bored',
    weather: 'Foggy',
    emoji: '🌫️',
    text: 'This dull and repetitive afternoon meeting makes me want to yawn.',
  },
  {
    label: 'Fearful',
    weather: 'Stormy',
    emoji: '🌩️',
    text: 'I feel nervous and scared about walking alone in the dark storm.',
  },
];
