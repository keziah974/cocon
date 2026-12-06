/** Catégories de dépenses récurrentes. Source unique de vérité pour l'API et le front (DRY). */
export const CATEGORIES = [
  'housing',
  'energy',
  'insurance',
  'subscription',
  'telecom',
  'transport',
  'health',
  'loan',
  'savings',
  'other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  housing: 'Logement',
  energy: 'Énergie',
  insurance: 'Assurance',
  subscription: 'Abonnement',
  telecom: 'Internet & mobile',
  transport: 'Transport',
  health: 'Santé',
  loan: 'Crédit',
  savings: 'Épargne',
  other: 'Autre',
};
