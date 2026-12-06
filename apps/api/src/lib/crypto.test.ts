import { describe, expect, it } from 'vitest';
import { AesGcmSecretBox, generateToken } from './crypto';

describe('crypto', () => {
  const box = new AesGcmSecretBox(Buffer.alloc(32, 1).toString('base64'));

  it('chiffre et déchiffre un secret', () => {
    const encrypted = box.encrypt('jeton-linky');
    expect(encrypted).not.toContain('jeton-linky');
    expect(box.decrypt(encrypted)).toBe('jeton-linky');
  });

  it('détecte toute altération (chiffrement authentifié)', () => {
    const [v, iv, tag, data] = box.encrypt('secret').split(':');
    const tampered = [v, iv, tag, Buffer.from('autre').toString('base64')].join(':');
    expect(() => box.decrypt(tampered)).toThrow();
    expect(data).toBeDefined();
  });

  it('génère des jetons de 256 bits en base64url', () => {
    expect(generateToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});
