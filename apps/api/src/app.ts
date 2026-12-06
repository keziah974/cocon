import Fastify, { type FastifyInstance } from 'fastify';
import multipart from '@fastify/multipart';
import type { Env } from './config/env';
import type { Database } from './db/client';
import { createContainer, type ContainerOverrides } from './container';
import { adminRoutes } from './modules/admin/admin.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { energyRoutes } from './modules/energy/energy.routes';
import { expensesRoutes } from './modules/expenses/expenses.routes';
import { invoicesRoutes } from './modules/invoices/invoices.routes';
import { summaryRoutes } from './modules/summary/summary.routes';
import { registerErrorHandler } from './plugins/error-handler';
import { registerSecurity } from './plugins/security';
import { SessionCookie } from './plugins/session-cookie';

export async function buildApp(env: Env, db: Database, overrides: ContainerOverrides = {}): Promise<FastifyInstance> {
  const app = Fastify({
    trustProxy: env.TRUST_PROXY,
    bodyLimit: 100 * 1024,
    logger: {
      level: env.NODE_ENV === 'test' ? 'silent' : 'info',
      // Aucune donnée sensible dans les journaux (OWASP A09).
      redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
    },
  });

  registerErrorHandler(app);
  await registerSecurity(app, env.APP_ORIGIN);
  await app.register(multipart, { limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 5 } });

  const container = createContainer(env, db, app.log, overrides);
  const cookie = new SessionCookie({ secure: env.NODE_ENV === 'production' });

  // Authentification : résout la session à partir du cookie pour chaque requête.
  app.decorateRequest('user', null);
  app.decorateRequest('sessionId', null);
  app.addHook('preHandler', async (req, reply) => {
    const token = cookie.read(req);
    if (!token) return;
    const resolved = await container.sessions.resolve(token);
    if (!resolved) {
      cookie.clear(reply);
      return;
    }
    req.user = resolved.user;
    req.sessionId = resolved.sessionId;
    if (resolved.renewed) cookie.set(reply, resolved.renewed.token, resolved.renewed.expiresAt);
  });

  app.get('/api/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes({ auth: container.auth, reset: container.reset, cookie }), { prefix: '/api/auth' });
  await app.register(expensesRoutes(container), { prefix: '/api/expenses' });
  await app.register(summaryRoutes(container), { prefix: '/api/summary' });
  await app.register(invoicesRoutes(container), { prefix: '/api/invoices' });
  await app.register(energyRoutes(container), { prefix: '/api/energy' });
  await app.register(adminRoutes(container), { prefix: '/api/admin' });

  // Ménage périodique des sessions expirées.
  const purge = setInterval(() => container.sessions.purgeExpired().catch(() => undefined), 60 * 60 * 1000);
  purge.unref();
  app.addHook('onClose', async () => clearInterval(purge));

  return app;
}
