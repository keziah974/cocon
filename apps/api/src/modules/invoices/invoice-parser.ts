import type { Category, InvoiceExtraction } from '@cocon/shared';

interface KnownProvider {
  name: string;
  pattern: RegExp;
  category: Category;
}

/** Fournisseurs courants en France. Extensible sans toucher à l'algorithme (Open/Closed). */
export const KNOWN_PROVIDERS: KnownProvider[] = [
  { name: 'EDF', pattern: /\bEDF\b/i, category: 'energy' },
  { name: 'Engie', pattern: /\bengie\b/i, category: 'energy' },
  { name: 'TotalEnergies', pattern: /total\s?energies/i, category: 'energy' },
  { name: 'Ekwateur', pattern: /ekwateur/i, category: 'energy' },
  { name: 'Mint Énergie', pattern: /mint\s?[ée]nergie/i, category: 'energy' },
  { name: 'Veolia', pattern: /veolia/i, category: 'housing' },
  { name: 'Suez', pattern: /\bsuez\b/i, category: 'housing' },
  { name: 'Free', pattern: /\bfree\s?(mobile|box)?\b/i, category: 'telecom' },
  { name: 'Orange', pattern: /\borange\b/i, category: 'telecom' },
  { name: 'Sosh', pattern: /\bsosh\b/i, category: 'telecom' },
  { name: 'SFR', pattern: /\bSFR\b/, category: 'telecom' },
  { name: 'RED by SFR', pattern: /red by sfr/i, category: 'telecom' },
  { name: 'Bouygues Telecom', pattern: /bouygues\s?t[ée]l[ée]com/i, category: 'telecom' },
  { name: 'Netflix', pattern: /netflix/i, category: 'subscription' },
  { name: 'Spotify', pattern: /spotify/i, category: 'subscription' },
  { name: 'Deezer', pattern: /deezer/i, category: 'subscription' },
  { name: 'Disney+', pattern: /disney\s?(\+|plus)/i, category: 'subscription' },
  { name: 'Canal+', pattern: /canal\s?(\+|plus)/i, category: 'subscription' },
  { name: 'Amazon Prime', pattern: /amazon\s?prime/i, category: 'subscription' },
  { name: 'Apple', pattern: /\bapple\b|icloud/i, category: 'subscription' },
  { name: 'YouTube Premium', pattern: /youtube\s?premium/i, category: 'subscription' },
  { name: 'Basic-Fit', pattern: /basic[\s-]?fit/i, category: 'subscription' },
  { name: 'AXA', pattern: /\bAXA\b/, category: 'insurance' },
  { name: 'MAIF', pattern: /\bMAIF\b/i, category: 'insurance' },
  { name: 'MACIF', pattern: /\bMACIF\b/i, category: 'insurance' },
  { name: 'MAAF', pattern: /\bMAAF\b/i, category: 'insurance' },
  { name: 'Matmut', pattern: /matmut/i, category: 'insurance' },
  { name: 'GMF', pattern: /\bGMF\b/, category: 'insurance' },
  { name: 'Allianz', pattern: /allianz/i, category: 'insurance' },
  { name: 'Groupama', pattern: /groupama/i, category: 'insurance' },
  { name: 'Luko', pattern: /\bluko\b/i, category: 'insurance' },
  { name: 'Alan', pattern: /\balan\b/i, category: 'health' },
  { name: 'Mutuelle', pattern: /mutuelle/i, category: 'health' },
  { name: 'Navigo', pattern: /navigo/i, category: 'transport' },
  { name: 'SNCF', pattern: /\bSNCF\b/i, category: 'transport' },
];

const AMOUNT = String.raw`(\d{1,3}(?:[   .]\d{3})*,\d{2}|\d+[.,]\d{2})`;
const KEYWORD_AMOUNT = new RegExp(
  String.raw`(?:net\s+[àa]\s+payer|total\s+[àa]\s+payer|montant\s+(?:total\s+)?(?:ttc|[àa]\s+payer|pr[ée]lev[ée])|total\s+ttc|total)\D{0,40}?` +
    AMOUNT +
    String.raw`\s*(?:€|eur)?`,
  'gi',
);
const ANY_EURO_AMOUNT = new RegExp(AMOUNT + String.raw`\s*(?:€|eur\b)`, 'gi');

export function parseFrenchAmount(raw: string): number | null {
  const normalized = raw.replace(/[   ]/g, '');
  // « 1.234,56 » → 1234.56 ; « 12.50 » → 12.50
  const value = normalized.includes(',')
    ? Number(normalized.replace(/\./g, '').replace(',', '.'))
    : Number(normalized);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) : null;
}

function findAmount(text: string): number | null {
  const keywordMatches = [...text.matchAll(KEYWORD_AMOUNT)]
    .map((m) => parseFrenchAmount(m[1]!))
    .filter((v): v is number => v !== null);
  // Les libellés « net à payer / total TTC » sont généralement les derniers de la facture.
  if (keywordMatches.length > 0) return keywordMatches[keywordMatches.length - 1]!;

  const all = [...text.matchAll(ANY_EURO_AMOUNT)]
    .map((m) => parseFrenchAmount(m[1]!))
    .filter((v): v is number => v !== null);
  return all.length > 0 ? Math.max(...all) : null;
}

/**
 * Extraction heuristique (aucune donnée n'est envoyée à un service tiers) :
 * l'utilisateur valide et corrige toujours le résultat avant enregistrement.
 */
export function parseInvoiceText(text: string): InvoiceExtraction {
  const provider = KNOWN_PROVIDERS.find((p) => p.pattern.test(text));
  return {
    amountCents: findAmount(text),
    provider: provider?.name ?? null,
    category: provider?.category ?? null,
    label: provider ? provider.name : null,
  };
}
