import type { FastifyReply, FastifyRequest } from 'fastify';

export interface SessionCookieOptions {
  secure: boolean;
}

/**
 * Cookie de session : HttpOnly (inaccessible au JS → XSS), SameSite=Strict (CSRF),
 * Secure + préfixe __Host- en production (pas de Domain, Path=/ forcé).
 */
export class SessionCookie {
  readonly name: string;

  constructor(private readonly options: SessionCookieOptions) {
    this.name = options.secure ? '__Host-cocon_session' : 'cocon_session';
  }

  read(req: FastifyRequest): string | null {
    return req.cookies[this.name] ?? null;
  }

  set(reply: FastifyReply, token: string, expiresAt: Date): void {
    reply.setCookie(this.name, token, {
      httpOnly: true,
      secure: this.options.secure,
      sameSite: 'strict',
      path: '/',
      expires: expiresAt,
    });
  }

  clear(reply: FastifyReply): void {
    reply.clearCookie(this.name, { path: '/', secure: this.options.secure, sameSite: 'strict', httpOnly: true });
  }
}
