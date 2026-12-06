import { and, eq, lt, ne } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { sessions, users } from '../../db/schema';
import { generateToken, sha256 } from '../../lib/crypto';
import type { AuthUser, RequestContext } from '../../plugins/request-context';
import { toAuthUser } from './user.mapper';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RENEW_AFTER_MS = 60 * 60 * 1000;

export interface IssuedSession {
  token: string;
  expiresAt: Date;
}

export interface ResolvedSession {
  sessionId: string;
  user: AuthUser;
  renewed: IssuedSession | null;
}

/** Sessions serveur révocables (préférées aux JWT : déconnexion et blocage immédiats). */
export class SessionService {
  constructor(private readonly db: Database) {}

  async create(userId: string, ctx: RequestContext): Promise<IssuedSession> {
    const token = generateToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await this.db.insert(sessions).values({
      userId,
      tokenHash: sha256(token),
      expiresAt,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    });
    return { token, expiresAt };
  }

  async resolve(token: string): Promise<ResolvedSession | null> {
    const [row] = await this.db
      .select({ session: sessions, user: users })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(eq(sessions.tokenHash, sha256(token)))
      .limit(1);

    if (!row) return null;
    const now = Date.now();
    if (row.session.expiresAt.getTime() <= now || !row.user.isActive) {
      await this.db.delete(sessions).where(eq(sessions.id, row.session.id));
      return null;
    }

    // Expiration glissante : on prolonge au plus une fois par heure pour limiter les écritures.
    let renewed: IssuedSession | null = null;
    if (now - row.session.lastSeenAt.getTime() > RENEW_AFTER_MS) {
      const expiresAt = new Date(now + SESSION_TTL_MS);
      await this.db
        .update(sessions)
        .set({ lastSeenAt: new Date(now), expiresAt })
        .where(eq(sessions.id, row.session.id));
      renewed = { token, expiresAt };
    }

    return { sessionId: row.session.id, user: toAuthUser(row.user), renewed };
  }

  async revoke(sessionId: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.id, sessionId));
  }

  async revokeAllForUser(userId: string, exceptSessionId?: string): Promise<void> {
    const condition = exceptSessionId
      ? and(eq(sessions.userId, userId), ne(sessions.id, exceptSessionId))
      : eq(sessions.userId, userId);
    await this.db.delete(sessions).where(condition);
  }

  async purgeExpired(): Promise<void> {
    await this.db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  }
}
