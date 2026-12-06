import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { createDatabase } from '../src/db/client';
import type { MailMessage, Mailer } from '../src/lib/mailer';
import type { FileStorage } from '../src/lib/storage';

export const ORIGIN = 'http://localhost:5173';

export class MemoryMailer implements Mailer {
  sent: MailMessage[] = [];
  async send(message: MailMessage) {
    this.sent.push(message);
  }
}

export class MemoryStorage implements FileStorage {
  files = new Map<string, Buffer>();
  async save(key: string, data: Buffer) {
    this.files.set(key, data);
  }
  async read(key: string) {
    const f = this.files.get(key);
    if (!f) throw new Error('missing');
    return f;
  }
  async delete(key: string) {
    this.files.delete(key);
  }
  async deletePrefix(prefix: string) {
    for (const k of this.files.keys()) if (k.startsWith(prefix)) this.files.delete(k);
  }
}

export async function createTestApp() {
  const env = loadEnv({
    NODE_ENV: 'test',
    APP_ORIGIN: ORIGIN,
    DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://cocon:cocon@localhost:5432/cocon_test',
    ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64'),
  });
  const { db, pool } = createDatabase(env.DATABASE_URL);
  const here = path.dirname(fileURLToPath(import.meta.url));
  await migrate(db, { migrationsFolder: path.resolve(here, '../drizzle') });
  await db.execute(sql`truncate users, audit_logs cascade`);

  const mailer = new MemoryMailer();
  const storage = new MemoryStorage();
  const app = await buildApp(env, db, { mailer, storage, energyProviders: [] });
  return {
    app,
    db,
    mailer,
    storage,
    close: async () => {
      await app.close();
      await pool.end();
    },
  };
}

/** Petit client qui conserve le cookie de session, comme un navigateur. */
export class TestClient {
  private cookie: string | null = null;
  constructor(private readonly app: FastifyInstance) {}

  async request(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, payload?: unknown) {
    const res = await this.app.inject({
      method,
      url,
      payload: payload as never,
      headers: { origin: ORIGIN, ...(this.cookie ? { cookie: this.cookie } : {}) },
    });
    const setCookie = res.headers['set-cookie'];
    const raw = Array.isArray(setCookie) ? setCookie[0] : setCookie;
    if (raw) this.cookie = raw.split(';')[0]!.endsWith('=') ? null : raw.split(';')[0]!;
    return res;
  }

  async register(email: string, password = 'un-mot-de-passe-solide') {
    return this.request('POST', '/api/auth/register', { name: 'Test', email, password });
  }
}
