import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { energySettingsSchema, meterReadingSchema } from '@cocon/shared';
import { parse } from '../../lib/validation';
import { currentUser, requireAuth } from '../../plugins/request-context';
import type { EnergyService } from './energy.service';

export const energyRoutes =
  ({ energy }: { energy: EnergyService }): FastifyPluginAsync =>
  async (app) => {
    app.addHook('preHandler', requireAuth);

    app.get('/status', async (req) => energy.status(currentUser(req).id));

    app.put('/settings', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (req) =>
      energy.saveSettings(currentUser(req).id, parse(energySettingsSchema, req.body)),
    );

    app.delete('/settings', async (req, reply) => {
      await energy.disconnect(currentUser(req).id);
      return reply.status(204).send();
    });

    app.post('/sync', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (req) =>
      energy.sync(currentUser(req).id),
    );

    app.get('/consumption', async (req) => {
      const { months } = parse(z.object({ months: z.coerce.number().int().min(1).max(12).default(6) }), req.query);
      return energy.consumption(currentUser(req).id, months);
    });

    app.get('/readings', async (req) => energy.listReadings(currentUser(req).id));

    app.post('/readings', async (req, reply) => {
      await energy.addReading(currentUser(req).id, parse(meterReadingSchema, req.body));
      return reply.status(201).send();
    });

    app.delete('/readings/:date', async (req, reply) => {
      const { date } = parse(z.object({ date: z.iso.date() }), req.params);
      await energy.deleteReading(currentUser(req).id, date);
      return reply.status(204).send();
    });
  };
