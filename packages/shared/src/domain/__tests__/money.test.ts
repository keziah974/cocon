import { describe, expect, it } from 'vitest';
import { isDueInMonth, isActiveInMonth, monthlyEquivalentCents } from '../money';
import { addMonths, lastMonths } from '../month';

describe('money', () => {
  const yearly = { amountCents: 12_000, frequency: 'yearly' as const, startMonth: '2026-03' };

  it('lisse une dépense annuelle sur 12 mois', () => {
    expect(monthlyEquivalentCents(yearly)).toBe(1_000);
  });

  it("ne déclenche l'échéance annuelle que le mois anniversaire", () => {
    expect(isDueInMonth(yearly, '2026-03')).toBe(true);
    expect(isDueInMonth(yearly, '2026-04')).toBe(false);
    expect(isDueInMonth(yearly, '2027-03')).toBe(true);
  });

  it('respecte les bornes de début et de fin', () => {
    const exp = { ...yearly, frequency: 'monthly' as const, endMonth: '2026-06' };
    expect(isActiveInMonth(exp, '2026-02')).toBe(false);
    expect(isActiveInMonth(exp, '2026-06')).toBe(true);
    expect(isActiveInMonth(exp, '2026-07')).toBe(false);
  });
});

describe('month', () => {
  it('ajoute des mois en traversant les années', () => {
    expect(addMonths('2026-11', 3)).toBe('2027-02');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
  it('liste les derniers mois dans l’ordre', () => {
    expect(lastMonths('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02']);
  });
});
