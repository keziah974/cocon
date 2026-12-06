import { z } from 'zod';
import { CATEGORIES } from '../domain/categories';
import { FREQUENCIES } from '../domain/frequency';
import { MONTH_REGEX } from '../domain/month';

export const monthSchema = z.string().regex(MONTH_REGEX, 'Format attendu : AAAA-MM');

const amountCents = z
  .number()
  .int('Montant en centimes')
  .positive('Le montant doit être positif')
  .max(100_000_000, 'Montant trop élevé');

const baseExpense = {
  label: z.string().trim().min(1, 'Donne un nom à la dépense').max(120),
  category: z.enum(CATEGORIES),
  amountCents,
  notes: z.string().trim().max(500).optional().nullable(),
};

export const recurringExpenseSchema = z
  .object({
    ...baseExpense,
    frequency: z.enum(FREQUENCIES),
    startMonth: monthSchema,
    endMonth: monthSchema.optional().nullable(),
    provider: z.string().trim().max(120).optional().nullable(),
  })
  .refine((v) => !v.endMonth || v.endMonth >= v.startMonth, {
    message: 'La fin doit être après le début',
    path: ['endMonth'],
  });
export type RecurringExpenseInput = z.infer<typeof recurringExpenseSchema>;

export const oneOffExpenseSchema = z.object({ ...baseExpense, month: monthSchema });
export type OneOffExpenseInput = z.infer<typeof oneOffExpenseSchema>;

export const uuidParamSchema = z.object({ id: z.uuid() });
export const monthQuerySchema = z.object({ month: monthSchema });
