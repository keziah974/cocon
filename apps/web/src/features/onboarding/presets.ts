import type { Category, Frequency } from '@cocon/shared';

export interface Preset {
  label: string;
  emoji: string;
  category: Category;
  frequency: Frequency;
}

/** Suggestions rapides pour les personnes sans facture sous la main. */
export const PRESETS: Preset[] = [
  { label: 'Loyer', emoji: '🏠', category: 'housing', frequency: 'monthly' },
  { label: 'Électricité', emoji: '⚡', category: 'energy', frequency: 'monthly' },
  { label: 'Gaz', emoji: '🔥', category: 'energy', frequency: 'monthly' },
  { label: 'Eau', emoji: '💧', category: 'housing', frequency: 'quarterly' },
  { label: 'Box internet', emoji: '📶', category: 'telecom', frequency: 'monthly' },
  { label: 'Forfait mobile', emoji: '📱', category: 'telecom', frequency: 'monthly' },
  { label: 'Assurance habitation', emoji: '🛡️', category: 'insurance', frequency: 'yearly' },
  { label: 'Assurance auto', emoji: '🚗', category: 'insurance', frequency: 'monthly' },
  { label: 'Mutuelle', emoji: '🩺', category: 'health', frequency: 'monthly' },
  { label: 'Streaming', emoji: '🎬', category: 'subscription', frequency: 'monthly' },
  { label: 'Musique', emoji: '🎧', category: 'subscription', frequency: 'monthly' },
  { label: 'Salle de sport', emoji: '🏋️', category: 'subscription', frequency: 'monthly' },
  { label: 'Transports', emoji: '🚆', category: 'transport', frequency: 'monthly' },
  { label: 'Crédit', emoji: '🏦', category: 'loan', frequency: 'monthly' },
];
