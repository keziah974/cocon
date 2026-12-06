import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { users } from '../src/db/schema';
import { createTestApp, TestClient } from './helpers';

let ctx: Awaited<ReturnType<typeof createTestApp>>;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

describe('authentification', () => {
  it('inscrit, connecte et déconnecte un utilisateur', async () => {
    const client = new TestClient(ctx.app);
    const reg = await client.register('Alice@Example.com');
    expect(reg.statusCode).toBe(201);
    expect(reg.json()).toMatchObject({ email: 'alice@example.com', role: 'user' });
    expect(reg.json()).not.toHaveProperty('passwordHash');
    expect(reg.headers['set-cookie']).toMatch(/HttpOnly/);
    expect(reg.headers['set-cookie']).toMatch(/SameSite=Strict/);

    expect((await client.request('GET', '/api/auth/me')).statusCode).toBe(200);
    expect((await client.request('POST', '/api/auth/logout')).statusCode).toBe(204);
    expect((await client.request('GET', '/api/auth/me')).statusCode).toBe(401);
  });

  it('refuse un mot de passe trop court et un doublon', async () => {
    const client = new TestClient(ctx.app);
    expect((await client.register('bob@example.com', 'court')).statusCode).toBe(400);
    expect((await client.register('bob@example.com')).statusCode).toBe(201);
    expect((await new TestClient(ctx.app).register('bob@example.com')).statusCode).toBe(409);
  });

  it('renvoie le même message que le compte existe ou non', async () => {
    const client = new TestClient(ctx.app);
    const unknown = await client.request('POST', '/api/auth/login', { email: 'nobody@example.com', password: 'x' });
    const wrong = await client.request('POST', '/api/auth/login', { email: 'bob@example.com', password: 'x' });
    expect(unknown.statusCode).toBe(401);
    expect(wrong.json().message).toBe(unknown.json().message);
  });

  it('bloque une requête mutante venant d’une autre origine (CSRF)', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      headers: { origin: 'https://evil.example' },
      payload: { email: 'bob@example.com', password: 'x' },
    });
    expect(res.statusCode).toBe(403);
  });

  it('réinitialise le mot de passe via un lien à usage unique', async () => {
    const client = new TestClient(ctx.app);
    await client.register('carol@example.com');

    const forgot = await new TestClient(ctx.app).request('POST', '/api/auth/forgot-password', {
      email: 'carol@example.com',
    });
    expect(forgot.statusCode).toBe(202);
    await new Promise((r) => setTimeout(r, 300));
    const mail = ctx.mailer.sent.at(-1)!;
    const token = /#token=([\w-]{43})/.exec(mail.text)![1]!;

    const anon = new TestClient(ctx.app);
    const payload = { token, password: 'nouveau-mot-de-passe-long' };
    expect((await anon.request('POST', '/api/auth/reset-password', payload)).statusCode).toBe(204);
    expect((await anon.request('POST', '/api/auth/reset-password', payload)).statusCode).toBe(400);

    // L'ancienne session a été révoquée.
    expect((await client.request('GET', '/api/auth/me')).statusCode).toBe(401);
    const login = await anon.request('POST', '/api/auth/login', {
      email: 'carol@example.com',
      password: 'nouveau-mot-de-passe-long',
    });
    expect(login.statusCode).toBe(200);
  });

  it('ne divulgue rien pour une adresse inconnue', async () => {
    const before = ctx.mailer.sent.length;
    const res = await new TestClient(ctx.app).request('POST', '/api/auth/forgot-password', {
      email: 'ghost@example.com',
    });
    expect(res.statusCode).toBe(202);
    await new Promise((r) => setTimeout(r, 100));
    expect(ctx.mailer.sent.length).toBe(before);
  });

  it('verrouille le compte après 5 échecs', async () => {
    await new TestClient(ctx.app).register('dave@example.com');
    for (let i = 0; i < 5; i++) {
      await ctx.app.inject({
        method: 'POST',
        url: '/api/auth/login',
        headers: { origin: 'http://localhost:5173', 'x-forwarded-for': `10.0.0.${i}` },
        payload: { email: 'dave@example.com', password: 'mauvais' },
      });
    }
    const row = await ctx.db.query.users.findFirst({ where: eq(users.email, 'dave@example.com') });
    expect(row?.lockedUntil).not.toBeNull();
  });
});
