import { useState } from 'react';
import { z } from 'zod';
import { ExternalLink, Gauge, PlugZap } from 'lucide-react';
import { prmSchema, type EnergyStatusDto } from '@cocon/shared';
import { Button, Card, Field, Input, PasswordInput } from '@/components/ui';
import { api } from '@/lib/api';
import { useApiMutation } from '@/lib/queries';
import { useZodForm } from '@/lib/use-zod-form';
import { ENERGY_KEYS } from './keys';

const priceField = z
  .string()
  .trim()
  .refine((v) => /^\d+([.,]\d{1,5})?$/.test(v) && Number(v.replace(',', '.')) <= 5, 'Ex. 0,1952')
  .transform((v) => Number(v.replace(',', '.')));

const linkySchema = z.object({ prm: prmSchema, token: z.string().trim().min(20, 'Jeton trop court'), price: priceField });
const manualSchema = z.object({ price: priceField });

const DEFAULT_PRICE = '0,1952';

function LinkyForm() {
  const form = useZodForm(linkySchema, { prm: '', token: '', price: DEFAULT_PRICE });
  const { errors } = form.formState;
  const save = useApiMutation({
    fn: (v: z.output<typeof linkySchema>) =>
      api.put<EnergyStatusDto>('/energy/settings', { provider: 'conso-api', prm: v.prm, token: v.token, kwhPriceEuro: v.price }),
    invalidate: ENERGY_KEYS,
    success: 'Compteur connecté ⚡',
    onSuccess: () => api.post('/energy/sync').catch(() => undefined),
  });

  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate className="flex flex-col gap-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
        <li>
          Rends-toi sur{' '}
          <a href="https://conso.boris.sh" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-primary underline">
            conso.boris.sh <ExternalLink className="size-3" aria-hidden="true" />
          </a>{' '}
          et autorise l'accès à ton compteur via ton compte Enedis.
        </li>
        <li>Copie le jeton obtenu et ton numéro PRM (14 chiffres, sur ta facture ou ton Linky).</li>
      </ol>
      <Field label="Numéro PRM" error={errors.prm?.message}>
        <Input inputMode="numeric" autoComplete="off" maxLength={14} {...form.register('prm')} />
      </Field>
      <Field label="Jeton d'accès" error={errors.token?.message} hint="Stocké chiffré, jamais réaffiché.">
        <PasswordInput autoComplete="off" {...form.register('token')} />
      </Field>
      <Field label="Prix du kWh (€ TTC)" error={errors.price?.message} hint="Indiqué sur ta facture d'électricité.">
        <Input inputMode="decimal" {...form.register('price')} />
      </Field>
      <Button type="submit" size="lg" loading={save.isPending}>
        Connecter mon Linky
      </Button>
    </form>
  );
}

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
    { id: 'linky' as const, icon: PlugZap, title: 'Compteur Linky', text: 'Synchronisation automatique' },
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
            className={`rounded-3xl border-2 p-4 text-left transition ${
              mode === id ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
            }`}
          >
            <Icon className="mb-2 size-6 text-primary" aria-hidden="true" />
            <span className="block font-bold">{title}</span>
            <span className="block text-sm text-muted">{text}</span>
          </button>
        ))}
      </div>
      <Card>{mode === 'linky' ? <LinkyForm /> : <ManualForm />}</Card>
    </>
  );
}
