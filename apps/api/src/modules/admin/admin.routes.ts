import type { FastifyPluginAsync } from 'fastify';
import { adminListQuerySchema, adminUpdateUserSchema, uuidParamSchema } from '@cocon/shared';
import { parse } from '../../lib/validation';
import { currentUser, requestContext, requireAdmin } from '../../plugins/request-context';
import type { AdminService } from './admin.service';

export const adminRoutes =
  ({ admin }: { admin: AdminService }): FastifyPluginAsync =>
  async (app) => {
    // Toutes les routes de ce module exigent le rôle admin, vérifié côté serveur.
    app.addHook('preHandler', requireAdmin);

    app.get('/stats', async () => admin.stats());

    app.get('/users', async (req) => admin.listUsers(parse(adminListQuerySchema, req.query)));

    app.patch('/users/:id', async (req, reply) => {
      const { id } = parse(uuidParamSchema, req.params);
      await admin.updateUser(currentUser(req), id, parse(adminUpdateUserSchema, req.body), requestContext(req));
      return reply.status(204).send();
    });

    app.delete('/users/:id', async (req, reply) => {
      const { id } = parse(uuidParamSchema, req.params);
      await admin.deleteUser(currentUser(req), id, requestContext(req));
      return reply.status(204).send();
    });

    app.post('/users/:id/password-reset', async (req, reply) => {
      const { id } = parse(uuidParamSchema, req.params);
      await admin.sendPasswordReset(currentUser(req), id, requestContext(req));
      return reply.status(202).send();
    });

    app.get('/audit', async (req) => {
      const { page, pageSize } = parse(adminListQuerySchema, req.query);
      return admin.auditLog(page, pageSize);
    });
  };
