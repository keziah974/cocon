import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { formatCents, monthlyEquivalentCents, type RecurringExpenseDto, type UserDto } from '@cocon/shared';
import { useAuth } from '@/auth/AuthProvider';
import { Logo } from '@/components/layout/Logo';
import { Button, Card, Sheet } from '@/components/ui';
import { api } from '@/lib/api';
import { keys, useApiMutation, useApiQuery } from '@/lib/queries';
import { ExpenseRow } from '../expenses/ExpenseRow';
import { RecurringExpenseForm } from '../expenses/RecurringExpenseForm';
import type { RecurringFormValues } from '../expenses/forms';
import { InvoiceUploader } from '../invoices/InvoiceUploader';
import { useInvoiceToExpense } from '../invoices/useInvoiceToExpense';
import { PRESETS } from './presets';

const STEPS = ['Bienvenue', 'Factures', 'Sans facture', 'Terminé'] as const;

function AddedExpenses({ expenses }: { expenses: RecurringExpenseDto[] }) {
  if (expenses.length === 0) return null;
  const total = expenses.reduce((s, e) => s + monthlyEquivalentCents(e), 0);
  return (
    <Card className="mt-5 p-3">
      <p className="px-2 pb-1 text-sm font-bold text-muted">
        Déjà {expenses.length} dépense(s) · {formatCents(total)} / mois
      </p>
      <ul>
        {expenses.map((e) => (
          <li key={e.id}>
            <ExpenseRow category={e.category} label={e.label} meta={e.provider ?? ''} amount={formatCents(e.amountCents)} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Premier paramétrage guidé : factures d'abord, puis saisie libre pour le reste. */
export function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [preset, setPreset] = useState<Partial<RecurringFormValues> | null>(null);
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const invoiceFlow = useInvoiceToExpense();
  const { data: expenses = [] } = useApiQuery<RecurringExpenseDto[]>(keys.recurring, '/expenses/recurring');

  const finish = useApiMutation({
    fn: () => api.patch<UserDto>('/auth/me', { onboardingDone: true }),
    onSuccess: (updated) => {
      setUser(updated);
      navigate('/', { replace: true });
    },
  });

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-10">
      <ol className="mb-6 flex gap-2" aria-label="Étapes">
        {STEPS.map((label, i) => (
          <li key={label} className="flex-1" aria-current={i === step ? 'step' : undefined}>
            <span className={`block h-1.5 rounded-full ${i <= step ? 'bg-primary' : 'bg-line'}`} aria-hidden="true" />
            <span className="sr-only">
              {label} {i < step ? '(fait)' : i === step ? '(en cours)' : ''}
            </span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.section
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.25 }}
          className="flex-1"
          aria-live="polite"
        >
          {step === 0 && (
            <div className="flex flex-col items-center pt-10 text-center">
              <Logo className="animate-float mb-6 size-24" />
              <h1 className="text-4xl font-semibold">Bienvenue {user?.name} !</h1>
              <p className="mt-4 max-w-sm text-lg text-muted">
                En quelques minutes, on rassemble tes abonnements, assurances et charges pour que tu voies enfin
                clair dans ton mois.
              </p>
              <ul className="mt-8 flex flex-col gap-3 text-left">
                {['Envoie tes factures, on lit le montant', 'Ajoute le reste en deux tapotements', 'Suis ton budget mois après mois'].map(
                  (t) => (
                    <li key={t} className="flex items-center gap-3 font-bold">
                      <span className="grid size-7 place-items-center rounded-full bg-lime text-lime-fg" aria-hidden="true">
                        <Check className="size-4" />
                      </span>
                      {t}
                    </li>
                  ),
                )}
              </ul>
            </div>
          )}

          {step === 1 && (
            <>
              <h1 className="text-3xl font-semibold">Tes factures</h1>
              <p className="mt-2 mb-5 text-muted">
                Électricité, box, assurance… Envoie tes PDF ici, plusieurs à la fois si tu veux. Tu valides toujours ce qu'on a lu.
              </p>
              <InvoiceUploader onUploaded={invoiceFlow.review} />
              <AddedExpenses expenses={expenses} />
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="text-3xl font-semibold">Et sans facture ?</h1>
              <p className="mt-2 mb-5 text-muted">Touche une suggestion ou ajoute ta propre dépense.</p>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setPreset({ label: p.label, category: p.category, frequency: p.frequency })}
                    className="press inline-flex h-11 items-center gap-2 rounded-full border-2 border-line bg-surface px-4 font-bold transition hover:border-primary hover:bg-primary-soft"
                  >
                    <span aria-hidden="true">{p.emoji}</span> {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPreset({})}
                  className="press inline-flex h-11 items-center gap-2 rounded-full bg-lime px-4 font-bold text-lime-fg"
                >
                  + Autre
                </button>
              </div>
              <AddedExpenses expenses={expenses} />
            </>
          )}

          {step === 3 && (
            <div className="flex flex-col items-center pt-10 text-center">
              <span className="animate-float text-6xl" aria-hidden="true">💜</span>
              <h1 className="mt-4 text-4xl font-semibold">Ton cocon est prêt</h1>
              <p className="mt-3 max-w-sm text-lg text-muted">
                {expenses.length > 0
                  ? `${expenses.length} dépense(s) récurrente(s), soit ${formatCents(
                      expenses.reduce((s, e) => s + monthlyEquivalentCents(e), 0),
                    )} par mois.`
                  : 'Tu pourras ajouter tes dépenses à tout moment.'}
              </p>
              <p className="mt-3 max-w-sm text-muted">
                Astuce : connecte ton compteur Linky dans l'onglet Énergie, et installe Cocon sur ton écran d'accueil.
              </p>
            </div>
          )}
        </motion.section>
      </AnimatePresence>

      <div className="sticky bottom-4 mt-8 flex gap-3">
        {step > 0 && (
          <Button variant="secondary" size="icon" onClick={() => setStep((s) => s - 1)} aria-label="Étape précédente">
            <ArrowLeft className="size-5" aria-hidden="true" />
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button size="lg" className="flex-1" onClick={() => setStep((s) => s + 1)}>
            {step === 0 ? "C'est parti" : step === 1 && expenses.length === 0 ? 'Passer cette étape' : 'Continuer'}
            <ArrowRight className="size-5" aria-hidden="true" />
          </Button>
        ) : (
          <Button size="lg" className="flex-1" loading={finish.isPending} onClick={() => finish.mutate()}>
            Découvrir mon mois
          </Button>
        )}
      </div>

      <Sheet open={preset !== null} onOpenChange={(open) => !open && setPreset(null)} title="Nouvelle dépense">
        {preset && <RecurringExpenseForm key={preset.label ?? 'custom'} defaults={preset} onDone={() => setPreset(null)} />}
      </Sheet>
      {invoiceFlow.sheet}
    </main>
  );
}
