import type { Database } from '../db/client';
import { auditLogs } from '../db/schema';

export type AuditAction =
  | 'auth.register'
  | 'auth.login'
  | 'auth.login_failed'
  | 'auth.locked'
  | 'auth.logout'
  | 'auth.password_changed'
  | 'auth.reset_requested'
  | 'auth.reset_completed'
  | 'auth.account_deleted'
  | 'admin.user_updated'
  | 'admin.user_deleted'
  | 'admin.reset_sent';

export interface AuditEntry {
  action: AuditAction;
  actorId?: string | null;
  targetId?: string | null;
  ip?: string | null;
  meta?: Record<string, unknown>;
}

/** Journal de sécurité (OWASP A09) : qui a fait quoi, quand, depuis où. Jamais de secret dedans. */
export class AuditLogger {
  constructor(private readonly db: Database) {}

  async log(entry: AuditEntry): Promise<void> {
    await this.db.insert(auditLogs).values({
      action: entry.action,
      actorId: entry.actorId ?? null,
      targetId: entry.targetId ?? null,
      ip: entry.ip ?? null,
      meta: entry.meta ?? null,
    });
  }
}
