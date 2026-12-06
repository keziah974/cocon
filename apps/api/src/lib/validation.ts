import type { z } from 'zod';
import { Errors } from './errors';

/** Valide une entrée non fiable avec un schéma Zod partagé (OWASP A03 : validation côté serveur). */
export function parse<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const fields = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    throw Errors.badRequest('Certains champs sont invalides', fields);
  }
  return result.data;
}
