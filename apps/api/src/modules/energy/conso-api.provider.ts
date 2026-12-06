import { z } from 'zod';
import { Errors } from '../../lib/errors';
import type { DailyConsumption, EnergyDataProvider, MeterCredentials } from './energy-provider';

const responseSchema = z.object({
  reading_type: z.object({ unit: z.string() }).partial().optional(),
  interval_reading: z.array(z.object({ value: z.coerce.number(), date: z.string() })),
});

/**
 * Conso API (https://conso.boris.sh) : passerelle gratuite vers les données Enedis d'un
 * compteur Linky, pour un usage personnel. Le particulier obtient son jeton en donnant
 * son consentement sur le site, puis le colle dans Cocon.
 */
export class ConsoApiProvider implements EnergyDataProvider {
  readonly id = 'conso-api';

  constructor(
    private readonly baseUrl = 'https://conso.boris.sh/api',
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async fetchDailyConsumption(
    { prm, token }: MeterCredentials,
    start: string,
    end: string,
  ): Promise<DailyConsumption[]> {
    const url = new URL(`${this.baseUrl}/daily_consumption`);
    url.search = new URLSearchParams({ prm, start, end }).toString();

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'cocon-app/0.1', Accept: 'application/json' },
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw Errors.badGateway('Le service de données Linky ne répond pas');
    }

    if (response.status === 401 || response.status === 403) {
      throw Errors.badRequest('Jeton Linky refusé : vérifie le PRM et le jeton');
    }
    if (!response.ok) throw Errors.badGateway(`Le service Linky a répondu ${response.status}`);

    const parsed = responseSchema.safeParse(await response.json());
    if (!parsed.success) throw Errors.badGateway('Réponse inattendue du service Linky');

    const divisor = parsed.data.reading_type?.unit?.toLowerCase() === 'kwh' ? 1 : 1000;
    return parsed.data.interval_reading.map((r) => ({ date: r.date.slice(0, 10), kwh: r.value / divisor }));
  }
}
