import type { OneOffExpenseDto } from '@cocon/shared';
import { Button, Field, Input, Select, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { CATEGORY_OPTIONS } from '@/lib/categories';
import { centsToInput } from '@/lib/format';
import { EXPENSE_KEYS, useApiMutation } from '@/lib/queries';
import { useZodForm } from '@/lib/use-zod-form';
import { oneOffFormSchema } from './forms';

interface Props {
  month: string;
  expense?: OneOffExpenseDto;
  onDone: () => void;
}

export function OneOffExpenseForm({ month, expense, onDone }: Props) {
  const form = useZodForm(oneOffFormSchema, {
    label: expense?.label ?? '',
    category: expense?.category ?? 'other',
    amount: expense ? centsToInput(expense.amountCents) : '',
    month: expense?.month ?? month,
    notes: expense?.notes ?? '',
  });
  const { errors } = form.formState;
  const remove = useApiMutation({
    fn: (id: string) => api.delete(`/expenses/oneoff/${id}`),
    invalidate: EXPENSE_KEYS,
    success: 'Dépense supprimée',
    onSuccess: onDone,
  });

  const save = useApiMutation({
    fn: (body: unknown) =>
      expense ? api.put(`/expenses/oneoff/${expense.id}`, body) : api.post('/expenses/oneoff', body),
    invalidate: EXPENSE_KEYS,
    success: expense ? 'Dépense mise à jour' : 'Ajoutée à ce mois-ci',
    onSuccess: onDone,
  });

  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate className="flex flex-col gap-4">
      <Field label="Nom" error={errors.label?.message}>
        <Input placeholder="Cadeau, réparation…" autoComplete="off" {...form.register('label')} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Montant (€)" error={errors.amount?.message}>
          <Input inputMode="decimal" placeholder="25,00" autoComplete="off" {...form.register('amount')} />
        </Field>
        <Field label="Mois" error={errors.month?.message}>
          <Input type="month" {...form.register('month')} />
        </Field>
      </div>
      <Field label="Catégorie" error={errors.category?.message}>
        <Select {...form.register('category')}>
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Notes (optionnel)" error={errors.notes?.message}>
        <Textarea {...form.register('notes')} />
      </Field>
      <Button type="submit" size="lg" loading={save.isPending}>
        {expense ? 'Enregistrer' : 'Ajouter'}
      </Button>
      {expense && (
        <Button
          variant="danger"
          size="lg"
          loading={remove.isPending}
          onClick={() => confirm(`Supprimer « ${expense.label} » ?`) && remove.mutate(expense.id)}
        >
          Supprimer
        </Button>
      )}
    </form>
  );
}
