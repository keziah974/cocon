import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { uuidParamSchema } from '@cocon/shared';
import { Errors } from '../../lib/errors';
import { parse } from '../../lib/validation';
import { currentUser, requireAuth } from '../../plugins/request-context';
import type { InvoicesService } from './invoices.service';

export const invoicesRoutes =
  ({ invoices }: { invoices: InvoicesService }): FastifyPluginAsync =>
  async (app) => {
    app.addHook('preHandler', requireAuth);

    app.post('/', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req, reply) => {
      const file = await req.file();
      if (!file) throw Errors.badRequest('Aucun fichier reçu');
      const data = await file.toBuffer();
      if (file.file.truncated) throw Errors.badRequest('Fichier trop volumineux');
      const created = await invoices.upload(currentUser(req).id, { data, filename: file.filename });
      return reply.status(201).send(created);
    });

    app.get('/', async (req) => invoices.list(currentUser(req).id));

    app.get('/:id/file', async (req, reply) => {
      const { id } = parse(uuidParamSchema, req.params);
      const { row, data } = await invoices.download(currentUser(req).id, id);
      return reply
        .header('Content-Type', row.mimeType)
        .header('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(row.originalName)}`)
        .header('Cache-Control', 'private, no-store')
        .header('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox")
        .send(data);
    });

    app.patch('/:id', async (req) => {
      const { id } = parse(uuidParamSchema, req.params);
      const { expenseId } = parse(z.object({ expenseId: z.uuid().nullable() }), req.body);
      return invoices.attach(currentUser(req).id, id, expenseId);
    });

    app.delete('/:id', async (req, reply) => {
      const { id } = parse(uuidParamSchema, req.params);
      await invoices.delete(currentUser(req).id, id);
      return reply.status(204).send();
    });
  };
