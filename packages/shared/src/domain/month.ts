/** Un mois est représenté par une chaîne `YYYY-MM` : simple, triable, sérialisable. */
export type MonthKey = `${number}-${string}`;

export const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function parseMonthKey(month: string): { year: number; month: number } {
  if (!MONTH_REGEX.test(month)) throw new Error(`Mois invalide : ${month}`);
  const [y, m] = month.split('-');
  return { year: Number(y), month: Number(m) };
}

/** Index absolu d'un mois (nombre de mois depuis l'an 0) — pratique pour les calculs d'écart. */
export function monthIndex(month: string): number {
  const { year, month: m } = parseMonthKey(month);
  return year * 12 + (m - 1);
}

export function addMonths(month: string, delta: number): string {
  const idx = monthIndex(month) + delta;
  const year = Math.floor(idx / 12);
  const m = (idx % 12) + 1;
  return `${year}-${String(m).padStart(2, '0')}`;
}

/** Liste des `count` mois se terminant par `endMonth` (inclus), du plus ancien au plus récent. */
export function lastMonths(endMonth: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addMonths(endMonth, i - count + 1));
}
