import { FREQUENCIES, FREQUENCY_LABELS, toMonthKey, type RecurringExpenseDto } from '@cocon/shared';
import { Button, Field, Input, Select, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { CATEGORY_OPTIONS } from '@/lib/categories';
import { centsToInput } from '@/lib/format';
import { EXPENSE_KEYS, useApiMutation } from '@/lib/queries';
import { useZodForm } from '@/lib/use-zod-form';
import { recurringFormSchema, type RecurringFormValues } from './forms';

interface Props {
  expense?: RecurringExpenseDto;
  /** Pré-remplissage (ex. issu de l'analyse d'une facture). */
  defaults?: Partial<RecurringFormValues>;
  onDone: (expense: RecurringExpenseDto) => void;
}

function initialValues(expense?: RecurringExpenseDto, defaults?: Partial<RecurringFormValues>): RecurringFormValues {
  if (expense) {
    return {
      label: expense.label,
      category: expense.category,
      amount: centsToInput(expense.amountCents),
      frequency: expense.frequency,
      startMonth: expense.startMonth,
      endMonth: expense.endMonth ?? '',
      provider: expense.provider ?? '',
      notes: expense.notes ?? '',
    };
  }
  return {
    label: '',
    category: 'subscription',
    amount: '',
    frequency: 'monthly',
    startMonth: toMonthKey(new Date()),
    endMonth: '',
    provider: '',
    notes: '',
    ...defaults,
  };
}

export function RecurringExpenseForm({ expense, defaults, onDone }: Props) {
  const form = useZodForm(recurringFormSchema, initialValues(expense, defaults));
  const { errors } = form.formState;

  const save = useApiMutation({
    fn: (body: unknown) =>
      expense
        ? api.put<RecurringExpenseDto>(`/expenses/recurring/${expense.id}`, body)
        : api.post<RecurringExpenseDto>('/expenses/recurring', body),
    invalidate: EXPENSE_KEYS,
    success: expense ? 'Dépense mise à jour' : 'Dépense ajoutée 🎉',
    onSuccess: onDone,
  });

  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate className="flex flex-col gap-4">
      <Field label="Nom" error={errors.label?.message}>
        <Input placeholder="Netflix, assurance auto…" autoComplete="off" {...form.register('label')} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Montant (€)" error={errors.amount?.message}>
          <Input inputMode="decimal" placeholder="12,99" autoComplete="off" {...form.register('amount')} />
        </Field>
        <Field label="Fréquence" error={errors.frequency?.message}>
          <Select {...form.register('frequency')}>
            {FREQUENCIES.map((f) => (
              <option key={f} value={f}>
                {FREQUENCY_LABELS[f]}
              </option>
            ))}
          </Select>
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
      <div className="grid grid-cols-2 gap-3">
        <Field label="1er prélèvement" error={errors.startMonth?.message}>
          <Input type="month" {...form.register('startMonth')} />
        </Field>
        <Field label="Fin (optionnel)" error={errors.endMonth?.message}>
          <Input type="month" {...form.register('endMonth')} />
        </Field>
      </div>
      <Field label="Fournisseur (optionnel)" error={errors.provider?.message}>
        <Input autoComplete="organization" {...form.register('provider')} />
      </Field>
      <Field label="Notes (optionnel)" error={errors.notes?.message}>
        <Textarea {...form.register('notes')} />
      </Field>
      <Button type="submit" size="lg" loading={save.isPending}>
        {expense ? 'Enregistrer' : 'Ajouter la dépense'}
      </Button>
    </form>
  );
}
