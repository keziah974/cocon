import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues, type FieldValues } from 'react-hook-form';
import type { z } from 'zod';
import { ApiError } from './api';

/** Formulaire validé par le même schéma Zod que l'API (DRY front/back). */
export function useZodForm<S extends z.ZodType<FieldValues, FieldValues>>(
  schema: S,
  defaultValues?: DefaultValues<z.input<S>>,
) {
  return useForm<z.input<S>, unknown, z.output<S>>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onTouched',
  });
}

type SetError = (name: never, error: { message: string }) => void;

/** Reporte les erreurs de champ renvoyées par l'API sur le formulaire. Renvoie true si traité. */
export function applyServerErrors(setError: SetError, error: unknown): boolean {
  if (error instanceof ApiError && error.fields.length > 0) {
    for (const f of error.fields) setError(f.path as never, { message: f.message });
    return true;
  }
  return false;
}
