import { describe, expect, it } from 'vitest';
import { centsToInput, parseEuroInput } from '@/lib/format';
import { passwordScore } from '@/features/auth/PasswordStrength';

describe('saisie des montants', () => {
  it.each([
    ['12,99', 1299],
    ['12.5', 1250],
    ['1 200', 120_000],
    ['8 €', 800],
  ])('« %s » → %i centimes', (input, cents) => expect(parseEuroInput(input)).toBe(cents));

  it('rejette les saisies invalides', () => {
    expect(parseEuroInput('abc')).toBeNull();
    expect(parseEuroInput('1,234')).toBeNull();
  });

  it('reformate des centimes pour un champ', () => expect(centsToInput(1299)).toBe('12,99'));
});

describe('robustesse du mot de passe', () => {
  it('note la longueur avant tout', () => {
    expect(passwordScore('Court1!')).toBe(0);
    expect(passwordScore('une phrase bien douillette')).toBeGreaterThanOrEqual(2);
  });
});
