import { FileText, ImageIcon, Trash2 } from 'lucide-react';
import type { InvoiceDto, RecurringExpenseDto } from '@cocon/shared';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { keys, useApiMutation, useApiQuery } from '@/lib/queries';

export function InvoiceList({ expenses }: { expenses: RecurringExpenseDto[] }) {
  const { data: invoices = [] } = useApiQuery<InvoiceDto[]>(keys.invoices, '/invoices');
  const remove = useApiMutation({
    fn: (id: string) => api.delete(`/invoices/${id}`),
    invalidate: [keys.invoices, ['expenses']],
    success: 'Facture supprimée',
  });
  const labelOf = (id: string | null) => expenses.find((e) => e.id === id)?.label;

  if (invoices.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {invoices.map((invoice) => {
        const Icon = invoice.mimeType === 'application/pdf' ? FileText : ImageIcon;
        return (
          <li key={invoice.id} className="flex items-center gap-3 rounded-3xl px-2 py-2">
            <span className="grid size-10 place-items-center rounded-2xl bg-surface-2" aria-hidden="true">
              <Icon className="size-5 text-muted" />
            </span>
            <a
              href={`/api/invoices/${invoice.id}/file`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 flex-1 hover:underline"
            >
              <span className="block truncate font-bold">{invoice.originalName}</span>
              <span className="block truncate text-sm text-muted">
                {formatDate(invoice.createdAt)} · {labelOf(invoice.expenseId) ?? 'Non rattachée'}
              </span>
            </a>
            <button
              type="button"
              onClick={() => confirm('Supprimer cette facture ?') && remove.mutate(invoice.id)}
              className="grid size-10 place-items-center rounded-full text-muted hover:bg-danger-soft hover:text-danger"
              aria-label={`Supprimer ${invoice.originalName}`}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
