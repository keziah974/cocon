import { useState } from 'react';
import { CATEGORY_LABELS, type InvoiceDto, type RecurringExpenseDto } from '@cocon/shared';
import { Sheet } from '@/components/ui';
import { api } from '@/lib/api';
import { centsToInput } from '@/lib/format';
import { keys, useApiMutation } from '@/lib/queries';
import { RecurringExpenseForm } from '../expenses/RecurringExpenseForm';

/**
 * Après l'envoi d'une facture : ouvre le formulaire pré-rempli avec ce qui a été lu,
 * puis rattache la facture à la dépense créée.
 */
export function useInvoiceToExpense() {
  const [invoice, setInvoice] = useState<InvoiceDto | null>(null);
  const attach = useApiMutation({
    fn: ({ invoiceId, expenseId }: { invoiceId: string; expenseId: string }) =>
      api.patch(`/invoices/${invoiceId}`, { expenseId }),
    invalidate: [keys.invoices, ['expenses']],
  });

  const extracted = invoice?.extracted;
  const found = [
    extracted?.provider,
    extracted?.category && CATEGORY_LABELS[extracted.category],
    extracted?.amountCents && `${centsToInput(extracted.amountCents)} €`,
  ].filter(Boolean);

  const sheet = (
    <Sheet
      open={invoice !== null}
      onOpenChange={(open) => !open && setInvoice(null)}
      title="Vérifie la dépense"
      description={
        found.length > 0
          ? `On a repéré : ${found.join(' · ')}. Corrige si besoin.`
          : "On n'a pas réussi à lire cette facture, complète à la main."
      }
    >
      {invoice && (
        <RecurringExpenseForm
          key={invoice.id}
          defaults={{
            label: extracted?.label ?? invoice.originalName.replace(/\.[a-z0-9]+$/i, ''),
            category: extracted?.category ?? 'other',
            amount: extracted?.amountCents ? centsToInput(extracted.amountCents) : '',
            provider: extracted?.provider ?? '',
          }}
          onDone={(expense: RecurringExpenseDto) => {
            attach.mutate({ invoiceId: invoice.id, expenseId: expense.id });
            setInvoice(null);
          }}
        />
      )}
    </Sheet>
  );

  return { review: setInvoice, sheet };
}
