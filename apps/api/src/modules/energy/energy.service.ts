import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import type {
  EnergyConsumptionDto,
  EnergySettingsInput,
  EnergyStatusDto,
  MeterReadingInput,
} from '@cocon/shared';
import type { Database } from '../../db/client';
import { energyDaily, energySettings, meterReadings } from '../../db/schema';
import type { SecretBox } from '../../lib/crypto';
import { Errors } from '../../lib/errors';
import type { DailyConsumption, EnergyDataProvider } from './energy-provider';

const DAY_MS = 86_400_000;
const MAX_HISTORY_DAYS = 365;

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const addDays = (day: string, delta: number) => isoDay(new Date(Date.parse(`${day}T00:00:00Z`) + delta * DAY_MS));
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** Répartit la consommation entre deux relevés d'index de façon uniforme sur les jours écoulés. */
export function dailyFromReadings(readings: { day: string; indexKwh: number }[]): DailyConsumption[] {
  const sorted = [...readings].sort((a, b) => a.day.localeCompare(b.day));
  const result: DailyConsumption[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    const days = daysBetween(prev.day, curr.day);
    const delta = curr.indexKwh - prev.indexKwh;
    if (days <= 0 || delta < 0) continue;
    for (let d = 0; d < days; d++) result.push({ date: addDays(prev.day, d), kwh: delta / days });
  }
  return result;
}

export class EnergyService {
  constructor(
    private readonly db: Database,
    private readonly providers: Map<string, EnergyDataProvider>,
    private readonly secrets: SecretBox,
  ) {}

  async status(userId: string): Promise<EnergyStatusDto> {
    const row = await this.db.query.energySettings.findFirst({ where: eq(energySettings.userId, userId) });
    return {
      provider: row?.provider ?? null,
      prm: row?.prm ?? null,
      kwhPriceEuro: row?.kwhPriceEuro ?? null,
      lastSyncAt: row?.lastSyncAt?.toISOString() ?? null,
    };
  }

  async saveSettings(userId: string, input: EnergySettingsInput): Promise<EnergyStatusDto> {
    let values: typeof energySettings.$inferInsert;
    if (input.provider === 'conso-api') {
      // On vérifie les identifiants avant de les enregistrer (échec rapide et explicite).
      const yesterday = isoDay(new Date(Date.now() - DAY_MS));
      await this.provider('conso-api').fetchDailyConsumption(
        { prm: input.prm, token: input.token },
        addDays(yesterday, -7),
        yesterday,
      );
      values = {
        userId,
        provider: 'conso-api',
        prm: input.prm,
        tokenEncrypted: this.secrets.encrypt(input.token),
        kwhPriceEuro: input.kwhPriceEuro,
      };
    } else {
      values = { userId, provider: 'manual', prm: null, tokenEncrypted: null, kwhPriceEuro: input.kwhPriceEuro };
    }

    await this.db
      .insert(energySettings)
      .values(values)
      .onConflictDoUpdate({ target: energySettings.userId, set: { ...values, lastSyncAt: null } });
    return this.status(userId);
  }

  async disconnect(userId: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(energySettings).where(eq(energySettings.userId, userId));
      await tx.delete(energyDaily).where(eq(energyDaily.userId, userId));
      await tx.delete(meterReadings).where(eq(meterReadings.userId, userId));
    });
  }

  async sync(userId: string): Promise<{ imported: number }> {
    const settings = await this.db.query.energySettings.findFirst({ where: eq(energySettings.userId, userId) });
    if (!settings || settings.provider !== 'conso-api' || !settings.prm || !settings.tokenEncrypted) {
      throw Errors.badRequest('Aucun compteur Linky connecté');
    }

    const [last] = await this.db
      .select({ day: energyDaily.day })
      .from(energyDaily)
      .where(eq(energyDaily.userId, userId))
      .orderBy(desc(energyDaily.day))
      .limit(1);

    const end = isoDay(new Date()); // borne exclue : données disponibles jusqu'à hier
    const earliest = addDays(end, -MAX_HISTORY_DAYS);
    const start = last && last.day > earliest ? addDays(last.day, 1) : earliest;
    if (start >= end) return { imported: 0 };

    const days = await this.provider('conso-api').fetchDailyConsumption(
      { prm: settings.prm, token: this.secrets.decrypt(settings.tokenEncrypted) },
      start,
      end,
    );
    await this.upsertDaily(userId, days);
    await this.db.update(energySettings).set({ lastSyncAt: new Date() }).where(eq(energySettings.userId, userId));
    return { imported: days.length };
  }

  async consumption(userId: string, months: number): Promise<EnergyConsumptionDto> {
    const settings = await this.db.query.energySettings.findFirst({ where: eq(energySettings.userId, userId) });
    const since = new Date();
    since.setUTCMonth(since.getUTCMonth() - months + 1, 1);

    const rows = await this.db
      .select({ date: energyDaily.day, kwh: energyDaily.kwh })
      .from(energyDaily)
      .where(and(eq(energyDaily.userId, userId), gte(energyDaily.day, isoDay(since))))
      .orderBy(asc(energyDaily.day));

    const price = settings?.kwhPriceEuro ?? 0;
    const totals = new Map<string, number>();
    for (const r of rows) totals.set(r.date.slice(0, 7), (totals.get(r.date.slice(0, 7)) ?? 0) + r.kwh);

    return {
      days: rows.map((r) => ({ date: r.date, kwh: Math.round(r.kwh * 100) / 100 })),
      monthTotals: [...totals].map(([month, kwh]) => ({
        month,
        kwh: Math.round(kwh * 10) / 10,
        estimatedCents: Math.round(kwh * price * 100),
      })),
    };
  }

  async listReadings(userId: string) {
    return this.db
      .select({ date: meterReadings.day, indexKwh: meterReadings.indexKwh })
      .from(meterReadings)
      .where(eq(meterReadings.userId, userId))
      .orderBy(desc(meterReadings.day));
  }

  async addReading(userId: string, input: MeterReadingInput): Promise<void> {
    await this.db
      .insert(meterReadings)
      .values({ userId, day: input.date, indexKwh: input.indexKwh })
      .onConflictDoUpdate({
        target: [meterReadings.userId, meterReadings.day],
        set: { indexKwh: input.indexKwh },
      });
    await this.rebuildFromReadings(userId);
  }

  async deleteReading(userId: string, day: string): Promise<void> {
    await this.db.delete(meterReadings).where(and(eq(meterReadings.userId, userId), eq(meterReadings.day, day)));
    await this.rebuildFromReadings(userId);
  }

  private async rebuildFromReadings(userId: string): Promise<void> {
    const readings = await this.db
      .select({ day: meterReadings.day, indexKwh: meterReadings.indexKwh })
      .from(meterReadings)
      .where(eq(meterReadings.userId, userId));
    await this.db.transaction(async (tx) => {
      await tx.delete(energyDaily).where(eq(energyDaily.userId, userId));
      const days = dailyFromReadings(readings);
      if (days.length > 0) {
        await tx.insert(energyDaily).values(days.map((d) => ({ userId, day: d.date, kwh: d.kwh })));
      }
    });
  }

  private async upsertDaily(userId: string, days: DailyConsumption[]): Promise<void> {
    if (days.length === 0) return;
    await this.db
      .insert(energyDaily)
      .values(days.map((d) => ({ userId, day: d.date, kwh: d.kwh })))
      .onConflictDoUpdate({ target: [energyDaily.userId, energyDaily.day], set: { kwh: sql`excluded.kwh` } });
  }

  private provider(id: string): EnergyDataProvider {
    const provider = this.providers.get(id);
    if (!provider) throw Errors.badRequest(`Fournisseur ${id} indisponible`);
    return provider;
  }
}
