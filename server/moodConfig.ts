export type MoodLabel =
  | 'Happy'
  | 'Sad'
  | 'Angry'
  | 'Excited'
  | 'Calm'
  | 'Bored'
  | 'Fearful';

export interface MoodDefinition {
  mood: MoodLabel;
  weather: string;
  emoji: string;
  description: string;
  accentHex: string;
  surfaceTint: string;
  borderTint: string;
  textAccent: string;
}

export const MOOD_ORDER: MoodLabel[] = [
  'Happy',
  'Sad',
  'Angry',
  'Excited',
  'Calm',
  'Bored',
  'Fearful',
];

export const MOOD_DEFINITIONS: Record<MoodLabel, MoodDefinition> = {
  Happy: {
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
  Sad: {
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
  Angry: {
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
  Excited: {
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
  Calm: {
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
  Bored: {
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
  Fearful: {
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
};

export function isMoodLabel(value: string): value is MoodLabel {
  return value in MOOD_DEFINITIONS;
}
