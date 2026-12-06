import { z } from 'zod';
import { Trash2 } from 'lucide-react';
import { Button, Card, Field, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate, formatKwh } from '@/lib/format';
import { keys, useApiMutation, useApiQuery } from '@/lib/queries';
import { useZodForm } from '@/lib/use-zod-form';
import { ENERGY_KEYS } from './keys';

const readingForm = z.object({
  date: z.iso.date('Date invalide'),
  index: z
    .string()
    .trim()
    .refine((v) => /^\d+([.,]\d+)?$/.test(v), 'Index en kWh, ex. 12345')
    .transform((v) => Number(v.replace(',', '.'))),
});

export function ManualReadings() {
  const { data: readings = [] } = useApiQuery<{ date: string; indexKwh: number }[]>(keys.energyReadings, '/energy/readings');
  const form = useZodForm(readingForm, { date: new Date().toISOString().slice(0, 10), index: '' });
  const { errors } = form.formState;

  const add = useApiMutation({
    fn: (v: z.output<typeof readingForm>) => api.post('/energy/readings', { date: v.date, indexKwh: v.index }),
    invalidate: ENERGY_KEYS,
    success: 'Relevé enregistré',
    onSuccess: () => form.resetField('index'),
  });
  const remove = useApiMutation({
    fn: (date: string) => api.delete(`/energy/readings/${date}`),
    invalidate: ENERGY_KEYS,
  });

  return (
    <Card>
      <h2 className="mb-4 text-xl font-semibold">Nouveau relevé</h2>
      <form onSubmit={form.handleSubmit((v) => add.mutate(v))} noValidate className="grid grid-cols-2 gap-3">
        <Field label="Date" error={errors.date?.message}>
          <Input type="date" {...form.register('date')} />
        </Field>
        <Field label="Index (kWh)" error={errors.index?.message}>
          <Input inputMode="decimal" {...form.register('index')} />
        </Field>
        <Button type="submit" className="col-span-2" loading={add.isPending}>
          Enregistrer le relevé
        </Button>
      </form>
      {readings.length > 0 && (
        <ul className="mt-5 divide-y divide-line/60">
          {readings.map((r) => (
            <li key={r.date} className="flex items-center justify-between py-2">
              <span>{formatDate(r.date)}</span>
              <span className="flex items-center gap-2">
                <span className="tabular font-bold">{formatKwh(r.indexKwh)}</span>
                <button
                  type="button"
                  onClick={() => remove.mutate(r.date)}
                  className="grid size-9 place-items-center rounded-full text-muted hover:bg-danger-soft hover:text-danger"
                  aria-label={`Supprimer le relevé du ${formatDate(r.date)}`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {readings.length === 1 && <p className="mt-3 text-sm text-muted">Encore un relevé et on calcule ta consommation.</p>}
    </Card>
  );
}
