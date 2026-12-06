import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import type { AdminListQuery, AdminUpdateUserInput, AdminUserDto, AuditLogDto, Paginated } from '@cocon/shared';
import type { Database } from '../../db/client';
import { auditLogs, recurringExpenses, users } from '../../db/schema';
import type { AuditLogger } from '../../lib/audit';
import { Errors } from '../../lib/errors';
import type { FileStorage } from '../../lib/storage';
import type { AuthUser, RequestContext } from '../../plugins/request-context';
import type { PasswordResetService } from '../auth/password-reset.service';
import type { SessionService } from '../auth/session.service';

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

export class AdminService {
  constructor(
    private readonly db: Database,
    private readonly sessions: SessionService,
    private readonly reset: PasswordResetService,
    private readonly audit: AuditLogger,
    private readonly storage: FileStorage,
  ) {}

  async stats() {
    const [row] = await this.db
      .select({
        users: count(),
        active: sql<number>`count(*) filter (where ${users.isActive})::int`,
        admins: sql<number>`count(*) filter (where ${users.role} = 'admin')::int`,
        newThisMonth: sql<number>`count(*) filter (where ${users.createdAt} >= date_trunc('month', now()))::int`,
      })
      .from(users);
    return row!;
  }

  async listUsers(query: AdminListQuery): Promise<Paginated<AdminUserDto>> {
    const filter = query.q
      ? or(ilike(users.email, `%${escapeLike(query.q)}%`), ilike(users.name, `%${escapeLike(query.q)}%`))
      : undefined;

    const [rows, [{ total } = { total: 0 }]] = await Promise.all([
      this.db
        .select({
          user: users,
          expenseCount: sql<number>`(select count(*)::int from ${recurringExpenses} where ${recurringExpenses.userId} = ${users.id})`,
        })
        .from(users)
        .where(filter)
        .orderBy(desc(users.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ total: count() }).from(users).where(filter),
    ]);

    return {
      items: rows.map(({ user, expenseCount }) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        onboardingDone: user.onboardingDone,
        createdAt: user.createdAt.toISOString(),
        isActive: user.isActive,
        lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
        expenseCount,
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async updateUser(actor: AuthUser, id: string, input: AdminUpdateUserInput, ctx: RequestContext) {
    if (actor.id === id) throw Errors.badRequest('Tu ne peux pas modifier ton propre rôle ou statut ici');
    const [row] = await this.db.update(users).set(input).where(eq(users.id, id)).returning({ id: users.id });
    if (!row) throw Errors.notFound('Utilisateur introuvable');
    if (input.isActive === false) await this.sessions.revokeAllForUser(id);
    await this.audit.log({ action: 'admin.user_updated', actorId: actor.id, targetId: id, ip: ctx.ip, meta: input });
  }

  async deleteUser(actor: AuthUser, id: string, ctx: RequestContext): Promise<void> {
    if (actor.id === id) throw Errors.badRequest('Supprime ton propre compte depuis ton profil');
    const deleted = await this.db.delete(users).where(eq(users.id, id)).returning({ id: users.id });
    if (deleted.length === 0) throw Errors.notFound('Utilisateur introuvable');
    await this.storage.deletePrefix(id);
    await this.audit.log({ action: 'admin.user_deleted', actorId: actor.id, targetId: id, ip: ctx.ip });
  }

  /** L'admin ne voit ni ne choisit jamais le mot de passe : il déclenche l'envoi d'un lien. */
  async sendPasswordReset(actor: AuthUser, id: string, ctx: RequestContext): Promise<void> {
    const user = await this.db.query.users.findFirst({ where: and(eq(users.id, id), eq(users.isActive, true)) });
    if (!user) throw Errors.notFound('Utilisateur introuvable ou désactivé');
    await this.reset.issue(user.id, user.email, user.name);
    await this.audit.log({ action: 'admin.reset_sent', actorId: actor.id, targetId: id, ip: ctx.ip });
  }

  async auditLog(page: number, pageSize: number): Promise<Paginated<AuditLogDto>> {
    const [rows, [{ total } = { total: 0 }]] = await Promise.all([
      this.db
        .select({ log: auditLogs, actorEmail: users.email })
        .from(auditLogs)
        .leftJoin(users, eq(users.id, auditLogs.actorId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db.select({ total: count() }).from(auditLogs),
    ]);
    return {
      items: rows.map(({ log, actorEmail }) => ({
        id: log.id,
        action: log.action,
        actorEmail,
        targetId: log.targetId,
        ip: log.ip,
        createdAt: log.createdAt.toISOString(),
      })),
      total,
      page,
      pageSize,
    };
  }
}
