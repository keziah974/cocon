import { z } from 'zod';
import {
  CATEGORIES,
  FREQUENCIES,
  MONTH_REGEX,
  type OneOffExpenseInput,
  type RecurringExpenseInput,
} from '@cocon/shared';
import { parseEuroInput } from '@/lib/format';

/** Champ « montant » saisi en euros (texte) puis converti en centimes. */
const euroField = z
  .string()
  .trim()
  .min(1, 'Indique un montant')
  .refine((v) => (parseEuroInput(v) ?? 0) > 0, 'Montant invalide (ex. 12,99)');

const optionalText = z.string().trim().max(500).optional();
const optionalMonth = z
  .string()
  .optional()
  .refine((v) => !v || MONTH_REGEX.test(v), 'Format AAAA-MM');

/** Schéma du formulaire (saisie en euros) → converti au format attendu par l'API. */
export const recurringFormSchema = z
  .object({
    label: z.string().trim().min(1, 'Donne un nom à la dépense').max(120),
    category: z.enum(CATEGORIES),
    amount: euroField,
    frequency: z.enum(FREQUENCIES),
    startMonth: z.string().regex(MONTH_REGEX, 'Format AAAA-MM'),
    endMonth: optionalMonth,
    provider: optionalText,
    notes: optionalText,
  })
  .transform((v): RecurringExpenseInput => ({
    label: v.label,
    category: v.category,
    amountCents: parseEuroInput(v.amount)!,
    frequency: v.frequency,
    startMonth: v.startMonth,
    endMonth: v.endMonth || null,
    provider: v.provider || null,
    notes: v.notes || null,
  }))
  // La cohérence début/fin est revérifiée par le schéma partagé côté API.
  .refine((v) => !v.endMonth || v.endMonth >= v.startMonth, { message: 'La fin doit être après le début', path: ['endMonth'] });

export type RecurringFormValues = z.input<typeof recurringFormSchema>;

export const oneOffFormSchema = z
  .object({
    label: z.string().trim().min(1, 'Donne un nom à la dépense').max(120),
    category: z.enum(CATEGORIES),
    amount: euroField,
    month: z.string().regex(MONTH_REGEX),
    notes: optionalText,
  })
  .transform((v): OneOffExpenseInput => ({
    label: v.label,
    category: v.category,
    amountCents: parseEuroInput(v.amount)!,
    month: v.month,
    notes: v.notes || null,
  }));

export type OneOffFormValues = z.input<typeof oneOffFormSchema>;
