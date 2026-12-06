import { eq, sql } from 'drizzle-orm';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '@cocon/shared';
import type { Database } from '../../db/client';
import { users } from '../../db/schema';
import type { AuditLogger } from '../../lib/audit';
import { AppError, Errors } from '../../lib/errors';
import type { PasswordHasher } from '../../lib/password-hasher';
import type { FileStorage } from '../../lib/storage';
import type { AuthUser, RequestContext } from '../../plugins/request-context';
import type { IssuedSession, SessionService } from './session.service';
import { toAuthUser } from './user.mapper';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const INVALID_CREDENTIALS = 'E-mail ou mot de passe incorrect';

export interface AuthResult {
  user: AuthUser;
  session: IssuedSession;
}

export class AuthService {
  /** Hash factice pour que la vérification prenne le même temps qu'un compte existe ou non. */
  private dummyHash: Promise<string>;

  constructor(
    private readonly db: Database,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionService,
    private readonly audit: AuditLogger,
    private readonly storage: FileStorage,
  ) {
    this.dummyHash = hasher.hash('cocon-dummy-password-for-timing');
  }

  async register(input: RegisterInput, ctx: RequestContext): Promise<AuthResult> {
    const passwordHash = await this.hasher.hash(input.password);
    const [row] = await this.db
      .insert(users)
      .values({ email: input.email, name: input.name, passwordHash })
      .onConflictDoNothing({ target: users.email })
      .returning();
    if (!row) throw Errors.conflict('Un compte existe déjà avec cette adresse');

    await this.audit.log({ action: 'auth.register', actorId: row.id, ip: ctx.ip });
    return { user: toAuthUser(row), session: await this.sessions.create(row.id, ctx) };
  }

  async login(input: LoginInput, ctx: RequestContext): Promise<AuthResult> {
    const row = await this.db.query.users.findFirst({ where: eq(users.email, input.email) });

    if (!row) {
      await this.hasher.verify(await this.dummyHash, input.password);
      await this.audit.log({ action: 'auth.login_failed', ip: ctx.ip, meta: { reason: 'unknown_email' } });
      throw Errors.unauthorized(INVALID_CREDENTIALS);
    }

    if (row.lockedUntil && row.lockedUntil.getTime() > Date.now()) {
      throw new AppError(423, 'LOCKED', 'Compte temporairement verrouillé, réessaie dans quelques minutes');
    }

    const valid = await this.hasher.verify(row.passwordHash, input.password);
    if (!valid || !row.isActive) {
      await this.registerFailure(row.id, row.failedLoginCount, ctx);
      throw Errors.unauthorized(INVALID_CREDENTIALS);
    }

    await this.db
      .update(users)
      .set({ failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() })
      .where(eq(users.id, row.id));
    await this.audit.log({ action: 'auth.login', actorId: row.id, ip: ctx.ip });
    return { user: toAuthUser(row), session: await this.sessions.create(row.id, ctx) };
  }

  private async registerFailure(userId: string, previousCount: number, ctx: RequestContext) {
    const count = previousCount + 1;
    const lock = count >= MAX_FAILED_ATTEMPTS;
    await this.db
      .update(users)
      .set({
        failedLoginCount: lock ? 0 : sql`${users.failedLoginCount} + 1`,
        lockedUntil: lock ? new Date(Date.now() + LOCK_DURATION_MS) : undefined,
      })
      .where(eq(users.id, userId));
    await this.audit.log({ action: lock ? 'auth.locked' : 'auth.login_failed', targetId: userId, ip: ctx.ip });
  }

  async logout(sessionId: string, userId: string, ctx: RequestContext): Promise<void> {
    await this.sessions.revoke(sessionId);
    await this.audit.log({ action: 'auth.logout', actorId: userId, ip: ctx.ip });
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<AuthUser> {
    const [row] = await this.db.update(users).set(input).where(eq(users.id, userId)).returning();
    if (!row) throw Errors.notFound();
    return toAuthUser(row);
  }

  async changePassword(user: AuthUser, sessionId: string, input: ChangePasswordInput, ctx: RequestContext) {
    await this.assertPassword(user.id, input.currentPassword);
    await this.db
      .update(users)
      .set({ passwordHash: await this.hasher.hash(input.newPassword) })
      .where(eq(users.id, user.id));
    // Les autres appareils sont déconnectés : utile si le mot de passe a fuité.
    await this.sessions.revokeAllForUser(user.id, sessionId);
    await this.audit.log({ action: 'auth.password_changed', actorId: user.id, ip: ctx.ip });
  }

  /** Droit à l'effacement (RGPD art. 17) : supprime le compte, ses données et ses fichiers. */
  async deleteAccount(user: AuthUser, password: string, ctx: RequestContext): Promise<void> {
    await this.assertPassword(user.id, password);
    if (user.role === 'admin') {
      const [{ count } = { count: 0 }] = await this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(eq(users.role, 'admin'));
      if (count <= 1) throw Errors.conflict('Impossible de supprimer le dernier administrateur');
    }
    await this.db.delete(users).where(eq(users.id, user.id));
    await this.storage.deletePrefix(user.id);
    await this.audit.log({ action: 'auth.account_deleted', targetId: user.id, ip: ctx.ip });
  }

  private async assertPassword(userId: string, password: string): Promise<void> {
    const row = await this.db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!row || !(await this.hasher.verify(row.passwordHash, password))) {
      throw Errors.badRequest('Mot de passe actuel incorrect');
    }
  }
}
