import type { FastifyPluginAsync } from 'fastify';
import { monthQuerySchema } from '@cocon/shared';
import { parse } from '../../lib/validation';
import { currentUser, requireAuth } from '../../plugins/request-context';
import type { SummaryService } from './summary.service';

export const summaryRoutes =
  ({ summary }: { summary: SummaryService }): FastifyPluginAsync =>
  async (app) => {
    app.get('/', { preHandler: requireAuth }, async (req) => {
      const { month } = parse(monthQuerySchema, req.query);
      return summary.forMonth(currentUser(req).id, month);
    });
  };
