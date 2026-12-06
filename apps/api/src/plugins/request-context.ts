import type { FastifyRequest } from 'fastify';
import type { Role } from '@cocon/shared';
import { Errors } from '../lib/errors';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  onboardingDone: boolean;
  createdAt: Date;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthUser | null;
    sessionId: string | null;
  }
}

export interface RequestContext {
  ip: string;
  userAgent: string | null;
}

export function requestContext(req: FastifyRequest): RequestContext {
  return { ip: req.ip, userAgent: req.headers['user-agent']?.slice(0, 300) ?? null };
}

/** Récupère l'utilisateur authentifié ou lève une 401 — évite les `!` partout dans les handlers. */
export function currentUser(req: FastifyRequest): AuthUser {
  if (!req.user) throw Errors.unauthorized();
  return req.user;
}

export async function requireAuth(req: FastifyRequest): Promise<void> {
  currentUser(req);
}

/** Contrôle d'accès basé sur le rôle, vérifié côté serveur (OWASP A01). */
export async function requireAdmin(req: FastifyRequest): Promise<void> {
  if (currentUser(req).role !== 'admin') throw Errors.forbidden();
}
