import { buildApp } from './app';
import { loadEnv } from './config/env';
import { createDatabase } from './db/client';

const env = loadEnv();
const { db, pool } = createDatabase(env.DATABASE_URL);
const app = await buildApp(env, db);

const shutdown = async (signal: string) => {
  app.log.info(`${signal} reçu, arrêt en cours…`);
  await app.close();
  await pool.end();
  process.exit(0);
};
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

await app.listen({ host: env.HOST, port: env.PORT });
