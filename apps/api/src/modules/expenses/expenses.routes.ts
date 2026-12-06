import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { monthSchema, oneOffExpenseSchema, recurringExpenseSchema, uuidParamSchema } from '@cocon/shared';
import { parse } from '../../lib/validation';
import { currentUser, requireAuth } from '../../plugins/request-context';
import type { ExpensesService } from './expenses.service';

export const expensesRoutes =
  ({ expenses }: { expenses: ExpensesService }): FastifyPluginAsync =>
  async (app) => {
    app.addHook('preHandler', requireAuth);

    app.get('/recurring', async (req) => expenses.listRecurring(currentUser(req).id));

    app.post('/recurring', async (req, reply) => {
      const created = await expenses.createRecurring(currentUser(req).id, parse(recurringExpenseSchema, req.body));
      return reply.status(201).send(created);
    });

    app.put('/recurring/:id', async (req) => {
      const { id } = parse(uuidParamSchema, req.params);
      return expenses.updateRecurring(currentUser(req).id, id, parse(recurringExpenseSchema, req.body));
    });

    app.delete('/recurring/:id', async (req, reply) => {
      const { id } = parse(uuidParamSchema, req.params);
      await expenses.deleteRecurring(currentUser(req).id, id);
      return reply.status(204).send();
    });

    app.get('/oneoff', async (req) => {
      const { month } = parse(z.object({ month: monthSchema.optional() }), req.query);
      return expenses.listOneOff(currentUser(req).id, month);
    });

    app.post('/oneoff', async (req, reply) => {
      const created = await expenses.createOneOff(currentUser(req).id, parse(oneOffExpenseSchema, req.body));
      return reply.status(201).send(created);
    });

    app.put('/oneoff/:id', async (req) => {
      const { id } = parse(uuidParamSchema, req.params);
      return expenses.updateOneOff(currentUser(req).id, id, parse(oneOffExpenseSchema, req.body));
    });

    app.delete('/oneoff/:id', async (req, reply) => {
      const { id } = parse(uuidParamSchema, req.params);
      await expenses.deleteOneOff(currentUser(req).id, id);
      return reply.status(204).send();
    });
  };
