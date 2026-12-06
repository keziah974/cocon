import { describe, expect, it } from 'vitest';
import { ConsoApiProvider } from './conso-api.provider';
import { dailyFromReadings } from './energy.service';

describe('dailyFromReadings', () => {
  it('répartit la consommation entre deux relevés', () => {
    const days = dailyFromReadings([
      { day: '2026-01-11', indexKwh: 1030 },
      { day: '2026-01-01', indexKwh: 1000 },
    ]);
    expect(days).toHaveLength(10);
    expect(days[0]).toEqual({ date: '2026-01-01', kwh: 3 });
  });
});

describe('ConsoApiProvider', () => {
  it('convertit les Wh en kWh et transmet le jeton', async () => {
    let auth = '';
    const fakeFetch = (async (_url: URL, init: RequestInit) => {
      auth = (init.headers as Record<string, string>).Authorization!;
      return new Response(
        JSON.stringify({ reading_type: { unit: 'Wh' }, interval_reading: [{ value: '8500', date: '2026-01-01' }] }),
      );
    }) as unknown as typeof fetch;
    const provider = new ConsoApiProvider('https://example.test/api', fakeFetch);
    const result = await provider.fetchDailyConsumption({ prm: '12345678901234', token: 'tok' }, '2026-01-01', '2026-01-02');
    expect(result).toEqual([{ date: '2026-01-01', kwh: 8.5 }]);
    expect(auth).toBe('Bearer tok');
  });
});
