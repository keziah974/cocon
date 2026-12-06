import { FREQUENCY_MONTHS, type Frequency } from './frequency';
import { monthIndex } from './month';

/** Les montants sont toujours manipulés en centimes (entiers) pour éviter les erreurs d'arrondi. */
export function eurosToCents(euros: number): number {
  return Math.round(euros * 100);
}

export function centsToEuros(cents: number): number {
  return cents / 100;
}

const formatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

export function formatCents(cents: number): string {
  return formatter.format(cents / 100);
}

export interface RecurringLike {
  amountCents: number;
  frequency: Frequency;
  startMonth: string;
  endMonth?: string | null;
}

export function isActiveInMonth(expense: RecurringLike, month: string): boolean {
  const idx = monthIndex(month);
  if (idx < monthIndex(expense.startMonth)) return false;
  if (expense.endMonth && idx > monthIndex(expense.endMonth)) return false;
  return true;
}

/** Montant « lissé » sur un mois : une assurance annuelle de 120 € coûte 10 €/mois. */
export function monthlyEquivalentCents(expense: RecurringLike): number {
  return Math.round(expense.amountCents / FREQUENCY_MONTHS[expense.frequency]);
}

/** Vrai si une échéance tombe réellement pendant ce mois (prélèvement effectif). */
export function isDueInMonth(expense: RecurringLike, month: string): boolean {
  if (!isActiveInMonth(expense, month)) return false;
  const elapsed = monthIndex(month) - monthIndex(expense.startMonth);
  return elapsed % FREQUENCY_MONTHS[expense.frequency] === 0;
}
