import { z } from 'zod';

export const ENERGY_PROVIDERS = ['conso-api', 'manual'] as const;
export type EnergyProviderId = (typeof ENERGY_PROVIDERS)[number];

/** PRM = Point Référence Mesure, identifiant à 14 chiffres d'un compteur Linky. */
export const prmSchema = z.string().regex(/^\d{14}$/, 'Le PRM comporte 14 chiffres');

export const energySettingsSchema = z.discriminatedUnion('provider', [
  z.object({
    provider: z.literal('conso-api'),
    prm: prmSchema,
    token: z.string().trim().min(20).max(2048),
    kwhPriceEuro: z.number().min(0).max(5),
  }),
  z.object({
    provider: z.literal('manual'),
    kwhPriceEuro: z.number().min(0).max(5),
  }),
]);
export type EnergySettingsInput = z.infer<typeof energySettingsSchema>;

export const meterReadingSchema = z.object({
  date: z.iso.date(),
  indexKwh: z.number().nonnegative().max(10_000_000),
});
export type MeterReadingInput = z.infer<typeof meterReadingSchema>;
