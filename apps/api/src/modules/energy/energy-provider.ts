export interface DailyConsumption {
  /** Jour au format AAAA-MM-JJ. */
  date: string;
  kwh: number;
}

export interface MeterCredentials {
  prm: string;
  token: string;
}

/**
 * Abstraction d'une source de données de compteur (Dependency Inversion) :
 * Conso API aujourd'hui, Enedis Data Connect ou un module TIC demain.
 */
export interface EnergyDataProvider {
  readonly id: string;
  fetchDailyConsumption(credentials: MeterCredentials, start: string, end: string): Promise<DailyConsumption[]>;
}
