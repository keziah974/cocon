export { formatCents } from '@cocon/shared';

const monthFormatter = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const shortMonthFormatter = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
const dateTimeFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

const monthToDate = (month: string) => new Date(`${month}-01T12:00:00`);

export const formatMonth = (month: string) => {
  const label = monthFormatter.format(monthToDate(month));
  return label.charAt(0).toUpperCase() + label.slice(1);
};
export const formatShortMonth = (month: string) => shortMonthFormatter.format(monthToDate(month)).replace('.', '');
export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFormatter.format(new Date(iso));
export const formatKwh = (kwh: number) => `${kwh.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} kWh`;

/** Convertit une saisie « 12,50 » ou « 12.5 » en centimes ; null si invalide. */
export function parseEuroInput(value: string): number | null {
  const normalized = value.replace(/\s|€/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');
