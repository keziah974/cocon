import { describe, expect, it } from 'vitest';
import { parseFrenchAmount, parseInvoiceText } from './invoice-parser';
import { sanitizeFileName } from './invoices.service';

describe('parseInvoiceText', () => {
  it('détecte fournisseur, catégorie et montant à payer', () => {
    const text = `EDF Facture n°123\nConsommation 45,20 €\nAbonnement 12,44 €\nMontant TTC à payer : 1 234,56 €`;
    expect(parseInvoiceText(text)).toEqual({
      amountCents: 123_456,
      provider: 'EDF',
      category: 'energy',
      label: 'EDF',
    });
  });

  it('se rabat sur le plus grand montant en euros', () => {
    expect(parseInvoiceText('Spotify Premium 10,99 € puis 11,99 €').amountCents).toBe(1199);
  });

  it('renvoie null quand rien n’est reconnu', () => {
    expect(parseInvoiceText('lorem ipsum')).toEqual({
      amountCents: null,
      provider: null,
      category: null,
      label: null,
    });
  });
});

describe('utilitaires', () => {
  it('parse les montants français', () => {
    expect(parseFrenchAmount('1.234,56')).toBe(123_456);
    expect(parseFrenchAmount('12.50')).toBe(1250);
  });
  it('neutralise les noms de fichiers dangereux', () => {
    expect(sanitizeFileName('../../etc/passwd<script>.pdf')).toBe('.._.._etc_passwd_script_.pdf');
  });
});
