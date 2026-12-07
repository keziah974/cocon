import { useState } from 'react';
import { z } from 'zod';
import { Gauge, PlugZap } from 'lucide-react';
import { Button, Card, Field, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useApiMutation } from '@/lib/queries';
import { useZodForm } from '@/lib/use-zod-form';
import { ENERGY_KEYS } from './keys';
import { LinkyWizard } from './LinkyWizard';

const priceField = z
  .string()
  .trim()
  .refine((v) => /^\d+([.,]\d{1,5})?$/.test(v) && Number(v.replace(',', '.')) <= 5, 'Ex. 0,1952')
  .transform((v) => Number(v.replace(',', '.')));

const manualSchema = z.object({ price: priceField });

const DEFAULT_PRICE = '0,1952';

function ManualForm() {
  const form = useZodForm(manualSchema, { price: DEFAULT_PRICE });
  const save = useApiMutation({
    fn: (v: z.output<typeof manualSchema>) => api.put('/energy/settings', { provider: 'manual', kwhPriceEuro: v.price }),
    invalidate: ENERGY_KEYS,
    success: 'Relevés manuels activés',
  });
  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Note l'index de ton compteur de temps en temps (par ex. le 1er du mois) : Cocon calcule ta consommation.
      </p>
      <Field label="Prix du kWh (€ TTC)" error={form.formState.errors.price?.message}>
        <Input inputMode="decimal" {...form.register('price')} />
      </Field>
      <Button type="submit" size="lg" variant="secondary" loading={save.isPending}>
        Utiliser les relevés manuels
      </Button>
    </form>
  );
}

export function EnergySetup() {
  const [mode, setMode] = useState<'linky' | 'manual'>('linky');
  const options = [
    { id: 'linky' as const, icon: PlugZap, title: 'Compteur Linky', text: 'Tutoriel guidé, 5 min' },
    { id: 'manual' as const, icon: Gauge, title: 'Relevés manuels', text: 'Tout type de compteur' },
  ];
  return (
    <>
      <div role="radiogroup" aria-label="Mode de suivi" className="mb-4 grid grid-cols-2 gap-3">
        {options.map(({ id, icon: Icon, title, text }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={mode === id}
            onClick={() => setMode(id)}
            className={`press rounded-3xl border-2 p-4 text-left transition ${
              mode === id ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
            }`}
          >
            <Icon className="mb-2 size-6 text-primary-ink" aria-hidden="true" />
            <span className="block font-bold">{title}</span>
            <span className="block text-sm text-muted">{text}</span>
          </button>
        ))}
      </div>
      <Card>{mode === 'linky' ? <LinkyWizard /> : <ManualForm />}</Card>
    </>
  );
}
