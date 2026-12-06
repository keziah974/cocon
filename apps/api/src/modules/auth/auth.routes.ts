import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '@cocon/shared';
import { parse } from '../../lib/validation';
import { currentUser, requestContext, requireAuth } from '../../plugins/request-context';
import type { SessionCookie } from '../../plugins/session-cookie';
import { strictRateLimit } from '../../plugins/security';
import type { AuthService } from './auth.service';
import type { PasswordResetService } from './password-reset.service';
import { toUserDto } from './user.mapper';

interface Deps {
  auth: AuthService;
  reset: PasswordResetService;
  cookie: SessionCookie;
}

export const authRoutes =
  ({ auth, reset, cookie }: Deps): FastifyPluginAsync =>
  async (app) => {
    app.post('/register', { config: strictRateLimit }, async (req, reply) => {
      const { user, session } = await auth.register(parse(registerSchema, req.body), requestContext(req));
      cookie.set(reply, session.token, session.expiresAt);
      return reply.status(201).send(toUserDto(user));
    });

    app.post('/login', { config: strictRateLimit }, async (req, reply) => {
      const { user, session } = await auth.login(parse(loginSchema, req.body), requestContext(req));
      cookie.set(reply, session.token, session.expiresAt);
      return toUserDto(user);
    });

    app.post('/logout', { preHandler: requireAuth }, async (req, reply) => {
      await auth.logout(req.sessionId!, currentUser(req).id, requestContext(req));
      cookie.clear(reply);
      return reply.status(204).send();
    });

    app.get('/me', { preHandler: requireAuth }, async (req) => toUserDto(currentUser(req)));

    app.patch('/me', { preHandler: requireAuth }, async (req) => {
      const user = await auth.updateProfile(currentUser(req).id, parse(updateProfileSchema, req.body));
      return toUserDto(user);
    });

    app.delete('/me', { preHandler: requireAuth, config: strictRateLimit }, async (req, reply) => {
      const { password } = parse(z.object({ password: z.string().min(1).max(128) }), req.body);
      await auth.deleteAccount(currentUser(req), password, requestContext(req));
      cookie.clear(reply);
      return reply.status(204).send();
    });

    app.post('/change-password', { preHandler: requireAuth, config: strictRateLimit }, async (req, reply) => {
      await auth.changePassword(
        currentUser(req),
        req.sessionId!,
        parse(changePasswordSchema, req.body),
        requestContext(req),
      );
      return reply.status(204).send();
    });

    app.post('/forgot-password', { config: strictRateLimit }, async (req, reply) => {
      const { email } = parse(forgotPasswordSchema, req.body);
      // Traitement en arrière-plan : la réponse arrive en temps constant, compte existant ou non.
      reset.request(email, requestContext(req)).catch((err) => req.log.error({ err }, 'Envoi reset échoué'));
      return reply.status(202).send({ message: 'Si un compte existe, un e-mail vient de partir.' });
    });

    app.post('/reset-password', { config: strictRateLimit }, async (req, reply) => {
      const { token, password } = parse(resetPasswordSchema, req.body);
      await reset.reset(token, password, requestContext(req));
      return reply.status(204).send();
    });
  };
