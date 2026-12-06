import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

/** Jeton opaque de 256 bits, encodé base64url (43 caractères). */
export function generateToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Les jetons (session, reset) ne sont stockés qu'hachés : une fuite de BDD ne permet pas de les rejouer. */
export function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

export interface SecretBox {
  encrypt(plain: string): string;
  decrypt(payload: string): string;
}

/** Chiffrement authentifié AES-256-GCM pour les secrets tiers (ex. jeton Linky). */
export class AesGcmSecretBox implements SecretBox {
  private readonly key: Buffer;

  constructor(base64Key: string) {
    this.key = Buffer.from(base64Key, 'base64');
    if (this.key.length !== 32) throw new Error('La clé de chiffrement doit faire 32 octets');
  }

  encrypt(plain: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    return ['v1', iv, cipher.getAuthTag(), data].map((p) => (typeof p === 'string' ? p : p.toString('base64'))).join(':');
  }

  decrypt(payload: string): string {
    const [version, iv, tag, data] = payload.split(':');
    if (version !== 'v1' || !iv || !tag || !data) throw new Error('Format chiffré inconnu');
    const decipher = createDecipheriv('aes-256-gcm', this.key, Buffer.from(iv, 'base64'));
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
  }
}
