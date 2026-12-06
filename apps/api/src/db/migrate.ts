import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createDatabase } from './client';

const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL manquant');

const { db, pool } = createDatabase(url);
await migrate(db, { migrationsFolder: path.resolve(here, '../../drizzle') });
await pool.end();
console.log('✔ Migrations appliquées');
