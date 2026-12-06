import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { passwordResetTokens, users } from '../../db/schema';
import type { AuditLogger } from '../../lib/audit';
import { generateToken, sha256 } from '../../lib/crypto';
import { Errors } from '../../lib/errors';
import type { Mailer } from '../../lib/mailer';
import type { PasswordHasher } from '../../lib/password-hasher';
import type { RequestContext } from '../../plugins/request-context';
import type { SessionService } from './session.service';
import { resetPasswordEmail } from './emails';

const RESET_TTL_MS = 30 * 60 * 1000;

export class PasswordResetService {
  constructor(
    private readonly db: Database,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionService,
    private readonly mailer: Mailer,
    private readonly audit: AuditLogger,
    private readonly appOrigin: string,
  ) {}

  /**
   * Toujours silencieux pour l'appelant : on ne révèle jamais si l'adresse existe
   * (protection contre l'énumération de comptes).
   */
  async request(email: string, ctx: RequestContext): Promise<void> {
    const user = await this.db.query.users.findFirst({ where: eq(users.email, email) });
    if (!user || !user.isActive) return;
    await this.issue(user.id, user.email, user.name);
    await this.audit.log({ action: 'auth.reset_requested', targetId: user.id, ip: ctx.ip });
  }

  async issue(userId: string, email: string, name: string): Promise<void> {
    const token = generateToken();
    // Un seul lien valide à la fois.
    await this.db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
    await this.db.insert(passwordResetTokens).values({
      userId,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    });
    // Jeton dans le fragment (#) : il n'est ni envoyé au serveur ni présent dans le Referer.
    const link = `${this.appOrigin}/reinitialiser#token=${token}`;
    await this.mailer.send(resetPasswordEmail({ to: email, name, link, minutes: RESET_TTL_MS / 60_000 }));
  }

  async reset(token: string, password: string, ctx: RequestContext): Promise<void> {
    const now = new Date();
    const [row] = await this.db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, sha256(token)),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now),
        ),
      )
      .limit(1);
    if (!row) throw Errors.badRequest('Ce lien est invalide ou a expiré');

    const passwordHash = await this.hasher.hash(password);
    await this.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash, failedLoginCount: 0, lockedUntil: null })
        .where(eq(users.id, row.userId));
      await tx.update(passwordResetTokens).set({ usedAt: now }).where(eq(passwordResetTokens.id, row.id));
    });
    await this.sessions.revokeAllForUser(row.userId);
    await this.audit.log({ action: 'auth.reset_completed', targetId: row.userId, ip: ctx.ip });
  }
}
