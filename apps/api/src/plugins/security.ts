import type { FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { Errors } from '../lib/errors';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export async function registerSecurity(app: FastifyInstance, appOrigin: string): Promise<void> {
  // En-têtes de sécurité. L'API ne sert que du JSON : CSP la plus stricte possible.
  await app.register(helmet, {
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'same-origin' },
  });

  await app.register(cors, { origin: appOrigin, credentials: true });
  await app.register(cookie);

  // Limitation de débit globale ; les routes sensibles (login, reset…) ont leurs propres limites.
  await app.register(rateLimit, {
    global: true,
    max: 300,
    timeWindow: '1 minute',
    errorResponseBuilder: (_req, ctx) => ({
      statusCode: ctx.statusCode,
      code: 'TOO_MANY_REQUESTS',
      message: `Trop de tentatives, réessaie dans ${ctx.after}.`,
    }),
  });

  // Défense CSRF en profondeur (en plus de SameSite=Strict) : vérification de l'origine.
  app.addHook('onRequest', async (req) => {
    if (SAFE_METHODS.has(req.method)) return;
    const origin = req.headers.origin;
    if (origin !== undefined) {
      if (origin !== appOrigin) throw Errors.forbidden('Origine non autorisée');
      return;
    }
    const fetchSite = req.headers['sec-fetch-site'];
    if (fetchSite !== undefined && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      throw Errors.forbidden('Origine non autorisée');
    }
  });
}

/** Limites dédiées aux routes exposées au brute-force. */
export const strictRateLimit = { rateLimit: { max: 10, timeWindow: '15 minutes' } };
