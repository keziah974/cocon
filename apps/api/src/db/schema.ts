import { sql } from 'drizzle-orm';
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type { Category, EnergyProviderId, Frequency, InvoiceExtraction, Role } from '@cocon/shared';

const id = () => uuid('id').primaryKey().default(sql`gen_random_uuid()`);
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const userRef = () =>
  uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

export const users = pgTable(
  'users',
  {
    id: id(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').$type<Role>().notNull().default('user'),
    isActive: boolean('is_active').notNull().default(true),
    onboardingDone: boolean('onboarding_done').notNull().default(false),
    failedLoginCount: integer('failed_login_count').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('users_email_idx').on(t.email)],
);

export const sessions = pgTable(
  'sessions',
  {
    id: id(),
    userId: userRef(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    userAgent: text('user_agent'),
    ip: text('ip'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('sessions_token_idx').on(t.tokenHash), index('sessions_user_idx').on(t.userId)],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: id(),
    userId: userRef(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('reset_token_idx').on(t.tokenHash)],
);

export const recurringExpenses = pgTable(
  'recurring_expenses',
  {
    id: id(),
    userId: userRef(),
    label: text('label').notNull(),
    category: text('category').$type<Category>().notNull(),
    amountCents: integer('amount_cents').notNull(),
    frequency: text('frequency').$type<Frequency>().notNull(),
    startMonth: text('start_month').notNull(),
    endMonth: text('end_month'),
    provider: text('provider'),
    notes: text('notes'),
    createdAt: createdAt(),
  },
  (t) => [index('recurring_user_idx').on(t.userId)],
);

export const oneOffExpenses = pgTable(
  'oneoff_expenses',
  {
    id: id(),
    userId: userRef(),
    label: text('label').notNull(),
    category: text('category').$type<Category>().notNull(),
    amountCents: integer('amount_cents').notNull(),
    month: text('month').notNull(),
    notes: text('notes'),
    createdAt: createdAt(),
  },
  (t) => [index('oneoff_user_month_idx').on(t.userId, t.month)],
);

export const invoices = pgTable(
  'invoices',
  {
    id: id(),
    userId: userRef(),
    expenseId: uuid('expense_id').references(() => recurringExpenses.id, { onDelete: 'set null' }),
    storageKey: text('storage_key').notNull(),
    originalName: text('original_name').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    sha256: text('sha256').notNull(),
    extracted: jsonb('extracted').$type<InvoiceExtraction>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('invoices_user_idx').on(t.userId)],
);

export const energySettings = pgTable('energy_settings', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  provider: text('provider').$type<EnergyProviderId>().notNull(),
  prm: text('prm'),
  /** Jeton d'accès chiffré en AES-256-GCM (jamais renvoyé au client). */
  tokenEncrypted: text('token_encrypted'),
  kwhPriceEuro: doublePrecision('kwh_price_euro').notNull(),
  lastSyncAt: timestamp('last_sync_at', { withTimezone: true }),
});

/** Consommation journalière (kWh) — issue d'un fournisseur de données ou d'un relevé d'index. */
export const energyDaily = pgTable(
  'energy_daily',
  {
    userId: userRef(),
    day: date('day', { mode: 'string' }).notNull(),
    kwh: doublePrecision('kwh').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

export const meterReadings = pgTable(
  'meter_readings',
  {
    userId: userRef(),
    day: date('day', { mode: 'string' }).notNull(),
    indexKwh: doublePrecision('index_kwh').notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: id(),
    actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    targetId: text('target_id'),
    ip: text('ip'),
    meta: jsonb('meta').$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [index('audit_created_idx').on(t.createdAt)],
);

export type UserRow = typeof users.$inferSelect;
