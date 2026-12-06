import { useMemo, useState } from 'react';
import { Plus, ReceiptText, Trash2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  FREQUENCY_LABELS,
  formatCents,
  monthlyEquivalentCents,
  type Category,
  type RecurringExpenseDto,
} from '@cocon/shared';
import { Button, Card, EmptyState, PageHeader, Sheet, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { EXPENSE_KEYS, keys, useApiMutation, useApiQuery } from '@/lib/queries';
import { InvoiceList } from '../invoices/InvoiceList';
import { InvoiceUploader } from '../invoices/InvoiceUploader';
import { useInvoiceToExpense } from '../invoices/useInvoiceToExpense';
import { ExpenseRow } from './ExpenseRow';
import { RecurringExpenseForm } from './RecurringExpenseForm';

type Editing = RecurringExpenseDto | 'new' | null;

export function ExpensesPage() {
  const { data: expenses, isLoading } = useApiQuery<RecurringExpenseDto[]>(keys.recurring, '/expenses/recurring');
  const [editing, setEditing] = useState<Editing>(null);
  const invoiceFlow = useInvoiceToExpense();

  const remove = useApiMutation({
    fn: (id: string) => api.delete(`/expenses/recurring/${id}`),
    invalidate: EXPENSE_KEYS,
    success: 'Dépense supprimée',
    onSuccess: () => setEditing(null),
  });

  const groups = useMemo(() => {
    const map = new Map<Category, RecurringExpenseDto[]>();
    for (const e of expenses ?? []) map.set(e.category, [...(map.get(e.category) ?? []), e]);
    return [...map];
  }, [expenses]);

  const monthlyTotal = (expenses ?? []).reduce((s, e) => s + monthlyEquivalentCents(e), 0);

  return (
    <>
      <PageHeader
        title="Mes dépenses"
        subtitle={expenses?.length ? `${formatCents(monthlyTotal)} / mois en moyenne` : 'Tes charges récurrentes'}
        action={
          <Button size="icon" onClick={() => setEditing('new')} aria-label="Ajouter une dépense récurrente">
            <Plus className="size-5" aria-hidden="true" />
          </Button>
        }
      />

      {isLoading ? (
        <Spinner />
      ) : groups.length === 0 ? (
        <EmptyState icon={<ReceiptText className="size-7" />} title="Rien pour l'instant">
          Ajoute ton loyer, tes abonnements ou envoie une facture ci-dessous.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map(([category, items]) => (
            <Card key={category} className="p-3">
              <h2 className="px-2 pt-1 pb-1 font-sans text-sm font-extrabold tracking-wide text-muted uppercase">
                {CATEGORY_LABELS[category]}
              </h2>
              <ul>
                {items.map((e) => (
                  <li key={e.id}>
                    <ExpenseRow
                      category={e.category}
                      label={e.label}
                      meta={`${FREQUENCY_LABELS[e.frequency]}${e.invoiceCount ? ` · ${e.invoiceCount} facture(s)` : ''}`}
                      amount={formatCents(e.amountCents)}
                      onClick={() => setEditing(e)}
                    />
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}

      <section aria-labelledby="factures" className="mt-8">
        <h2 id="factures" className="mb-3 text-xl font-semibold">
          Mes factures
        </h2>
        <InvoiceUploader onUploaded={invoiceFlow.review} />
        <div className="mt-3">
          <InvoiceList expenses={expenses ?? []} />
        </div>
      </section>

      <Sheet
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing === 'new' ? 'Nouvelle dépense' : 'Modifier la dépense'}
      >
        {editing && (
          <>
            <RecurringExpenseForm
              key={editing === 'new' ? 'new' : editing.id}
              expense={editing === 'new' ? undefined : editing}
              onDone={() => setEditing(null)}
            />
            {editing !== 'new' && (
              <Button
                variant="danger"
                size="lg"
                className="mt-3"
                loading={remove.isPending}
                onClick={() => confirm(`Supprimer « ${editing.label} » ?`) && remove.mutate(editing.id)}
              >
                <Trash2 className="size-4" aria-hidden="true" /> Supprimer
              </Button>
            )}
          </>
        )}
      </Sheet>
      {invoiceFlow.sheet}
    </>
  );
}
