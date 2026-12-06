import { eq } from 'drizzle-orm';
import { emailSchema, passwordSchema } from '@cocon/shared';
import { createDatabase } from './client';
import { users } from './schema';
import { Argon2PasswordHasher } from '../lib/password-hasher';

/** Crée (ou promeut) le compte administrateur défini dans l'environnement. */
const email = emailSchema.parse(process.env.ADMIN_EMAIL);
const password = passwordSchema.parse(process.env.ADMIN_PASSWORD);

const { db, pool } = createDatabase(process.env.DATABASE_URL!);
const hasher = new Argon2PasswordHasher();
const existing = await db.query.users.findFirst({ where: eq(users.email, email) });

if (existing) {
  await db.update(users).set({ role: 'admin', isActive: true }).where(eq(users.id, existing.id));
  console.log(`✔ ${email} est maintenant administrateur`);
} else {
  await db.insert(users).values({
    email,
    name: 'Admin',
    passwordHash: await hasher.hash(password),
    role: 'admin',
    onboardingDone: true,
  });
  console.log(`✔ Administrateur ${email} créé`);
}
await pool.end();
