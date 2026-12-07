import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { energySettings } from '../src/db/schema';
import { createTestApp, TestClient } from './helpers';

let ctx: Awaited<ReturnType<typeof createTestApp>>;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(async () => ctx.close());

const settings = (token: string, prm = '12345678901234') => ({
  provider: 'conso-api',
  prm,
  token,
  kwhPriceEuro: 0.1952,
});

describe('clé Linky par compte', () => {
  it('chaque compte enregistre sa propre clé, chiffrée et jamais renvoyée', async () => {
    const alice = new TestClient(ctx.app);
    const bob = new TestClient(ctx.app);
    await alice.register('alice-energy@example.com');
    await bob.register('bob-energy@example.com');

    const saved = await alice.request('PUT', '/api/energy/settings', settings('valid-alice-token-0123456789'));
    expect(saved.statusCode).toBe(200);
    expect(JSON.stringify(saved.json())).not.toContain('valid-alice');
    expect(saved.json()).toMatchObject({ provider: 'conso-api', prm: '12345678901234' });

    // Bob ne voit rien de la configuration d'Alice.
    expect((await bob.request('GET', '/api/energy/status')).json().provider).toBeNull();

    // En base, la clé est chiffrée.
    const rows = await ctx.db.select().from(energySettings);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.tokenEncrypted).not.toContain('valid-alice');

    // Bob connecte le même compteur avec SA clé : les deux coexistent.
    await bob.request('PUT', '/api/energy/settings', settings('valid-bob-token-0123456789'));
    ctx.linky.tokensSeen = [];
    await alice.request('POST', '/api/energy/sync');
    await bob.request('POST', '/api/energy/sync');
    expect(ctx.linky.tokensSeen).toEqual(['valid-alice-token-0123456789', 'valid-bob-token-0123456789']);
  });

  it('refuse une clé invalide sans rien enregistrer', async () => {
    const carol = new TestClient(ctx.app);
    await carol.register('carol-energy@example.com');
    const res = await carol.request('PUT', '/api/energy/settings', settings('mauvaise-cle-0123456789'));
    expect(res.statusCode).toBe(400);
    expect((await carol.request('GET', '/api/energy/status')).json().provider).toBeNull();
  });

  it('met à jour la clé en conservant l’historique', async () => {
    const dan = new TestClient(ctx.app);
    await dan.register('dan-energy@example.com');
    await dan.request('PUT', '/api/energy/settings', settings('valid-first-token-0123456789'));
    await dan.request('POST', '/api/energy/sync');
    const before = (await dan.request('GET', '/api/energy/consumption?months=12')).json().days.length;
    expect(before).toBeGreaterThan(0);

    await dan.request('PUT', '/api/energy/settings', settings('valid-second-token-0123456789'));
    const after = (await dan.request('GET', '/api/energy/consumption?months=12')).json().days.length;
    expect(after).toBe(before);
  });
});
