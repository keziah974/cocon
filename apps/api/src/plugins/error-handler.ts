import type { FastifyError, FastifyInstance } from 'fastify';
import { AppError } from '../lib/errors';

/**
 * Gestion centralisée des erreurs : réponses homogènes, aucune trace interne renvoyée
 * au client (OWASP A05), journalisation des erreurs serveur.
 */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError | AppError, req, reply) => {
    if (error instanceof AppError) {
      return reply
        .status(error.statusCode)
        .send({ code: error.code, message: error.message, details: error.details });
    }

    const status = error.statusCode ?? 500;
    if (status >= 500) {
      req.log.error({ err: error }, 'Erreur serveur');
      return reply.status(500).send({ code: 'INTERNAL', message: 'Une erreur inattendue est survenue' });
    }

    const message =
      status === 429
        ? error.message
        : status === 413
          ? 'Fichier trop volumineux'
          : 'Requête invalide';
    return reply.status(status).send({ code: (error as { code?: string }).code ?? 'ERROR', message });
  });

  app.setNotFoundHandler((_req, reply) => {
    reply.status(404).send({ code: 'NOT_FOUND', message: 'Route introuvable' });
  });
}
