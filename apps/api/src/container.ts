import type { FastifyBaseLogger } from 'fastify';
import type { Env } from './config/env';
import type { Database } from './db/client';
import { AuditLogger } from './lib/audit';
import { AesGcmSecretBox } from './lib/crypto';
import { LogMailer, SmtpMailer, type Mailer } from './lib/mailer';
import { Argon2PasswordHasher } from './lib/password-hasher';
import { LocalFileStorage, type FileStorage } from './lib/storage';
import { AdminService } from './modules/admin/admin.service';
import { AuthService } from './modules/auth/auth.service';
import { PasswordResetService } from './modules/auth/password-reset.service';
import { SessionService } from './modules/auth/session.service';
import { ConsoApiProvider } from './modules/energy/conso-api.provider';
import type { EnergyDataProvider } from './modules/energy/energy-provider';
import { EnergyService } from './modules/energy/energy.service';
import { ExpensesService } from './modules/expenses/expenses.service';
import { InvoicesService } from './modules/invoices/invoices.service';
import { PdfTextExtractor } from './modules/invoices/text-extractor';
import { SummaryService } from './modules/summary/summary.service';

export interface ContainerOverrides {
  mailer?: Mailer;
  storage?: FileStorage;
  energyProviders?: EnergyDataProvider[];
}

/** Racine de composition : c'est le seul endroit où les implémentations concrètes sont choisies. */
export function createContainer(env: Env, db: Database, logger: FastifyBaseLogger, overrides: ContainerOverrides = {}) {
  const hasher = new Argon2PasswordHasher();
  const audit = new AuditLogger(db);
  const storage = overrides.storage ?? new LocalFileStorage(env.UPLOAD_DIR);
  const mailer = overrides.mailer ?? (env.SMTP_URL ? new SmtpMailer(env.SMTP_URL, env.MAIL_FROM) : new LogMailer(logger));
  const providers = overrides.energyProviders ?? [new ConsoApiProvider()];

  const sessions = new SessionService(db);
  const auth = new AuthService(db, hasher, sessions, audit, storage);
  const reset = new PasswordResetService(db, hasher, sessions, mailer, audit, env.APP_ORIGIN);
  const expenses = new ExpensesService(db);

  return {
    sessions,
    auth,
    reset,
    expenses,
    summary: new SummaryService(expenses),
    invoices: new InvoicesService(db, storage, [new PdfTextExtractor()], expenses, logger),
    energy: new EnergyService(db, new Map(providers.map((p) => [p.id, p])), new AesGcmSecretBox(env.ENCRYPTION_KEY)),
    admin: new AdminService(db, sessions, reset, audit, storage),
  };
}

export type Container = ReturnType<typeof createContainer>;
