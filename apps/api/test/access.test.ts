import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { users } from '../src/db/schema';
import { createTestApp, TestClient } from './helpers';

let ctx: Awaited<ReturnType<typeof createTestApp>>;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

const expense = {
  label: 'Netflix',
  category: 'subscription',
  amountCents: 1399,
  frequency: 'monthly',
  startMonth: '2026-01',
};

describe('contrôle d’accès', () => {
  it('empêche un utilisateur d’accéder aux dépenses d’un autre (IDOR)', async () => {
    const alice = new TestClient(ctx.app);
    const mallory = new TestClient(ctx.app);
    await alice.register('alice2@example.com');
    await mallory.register('mallory@example.com');

    const created = await alice.request('POST', '/api/expenses/recurring', expense);
    expect(created.statusCode).toBe(201);
    const { id } = created.json();

    expect((await mallory.request('PUT', `/api/expenses/recurring/${id}`, expense)).statusCode).toBe(404);
    expect((await mallory.request('DELETE', `/api/expenses/recurring/${id}`)).statusCode).toBe(404);
    expect((await mallory.request('GET', '/api/expenses/recurring')).json()).toEqual([]);
  });

  it('calcule le résumé mensuel avec lissage', async () => {
    const client = new TestClient(ctx.app);
    await client.register('summary@example.com');
    await client.request('POST', '/api/expenses/recurring', expense);
    await client.request('POST', '/api/expenses/recurring', {
      ...expense,
      label: 'Assurance habitation',
      category: 'insurance',
      amountCents: 24_000,
      frequency: 'yearly',
      startMonth: '2026-03',
    });
    await client.request('POST', '/api/expenses/oneoff', {
      label: 'Réparation chaudière',
      category: 'housing',
      amountCents: 9_000,
      month: '2026-03',
    });

    const march = (await client.request('GET', '/api/summary?month=2026-03')).json();
    expect(march.totalMonthlyCents).toBe(1399 + 2000 + 9000);
    expect(march.totalDueCents).toBe(1399 + 24_000 + 9000);
    const april = (await client.request('GET', '/api/summary?month=2026-04')).json();
    expect(april.totalDueCents).toBe(1399);
    expect(april.trend).toHaveLength(6);
  });

  it('réserve l’espace admin aux administrateurs', async () => {
    const user = new TestClient(ctx.app);
    await user.register('plain@example.com');
    expect((await user.request('GET', '/api/admin/users')).statusCode).toBe(403);
    expect((await new TestClient(ctx.app).request('GET', '/api/admin/users')).statusCode).toBe(401);

    const admin = new TestClient(ctx.app);
    await admin.register('boss@example.com');
    await ctx.db.update(users).set({ role: 'admin' }).where(eq(users.email, 'boss@example.com'));

    const list = await admin.request('GET', '/api/admin/users?q=plain');
    expect(list.statusCode).toBe(200);
    expect(list.json().items).toHaveLength(1);
    const target = list.json().items[0].id;

    expect((await admin.request('PATCH', `/api/admin/users/${target}`, { isActive: false })).statusCode).toBe(204);
    // La désactivation coupe immédiatement les sessions existantes.
    expect((await user.request('GET', '/api/auth/me')).statusCode).toBe(401);
  });

  it('refuse un fichier dont le contenu n’est pas un PDF ou une image', async () => {
    const client = new TestClient(ctx.app);
    await client.register('upload@example.com');
    const boundary = '----cocon';
    const body =
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="facture.pdf"\r\n` +
      `Content-Type: application/pdf\r\n\r\n<script>alert(1)</script>\r\n--${boundary}--\r\n`;
    const cookieRes = await client.request('GET', '/api/auth/me');
    expect(cookieRes.statusCode).toBe(200);
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/invoices',
      headers: {
        origin: 'http://localhost:5173',
        'content-type': `multipart/form-data; boundary=${boundary}`,
        cookie: (client as unknown as { cookie: string }).cookie,
      },
      payload: body,
    });
    expect(res.statusCode).toBe(415);
  });
});
