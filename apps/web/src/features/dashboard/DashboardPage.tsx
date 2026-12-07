import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FREQUENCY_LABELS,
  formatCents,
  type MonthSummaryDto,
  type MonthSummaryItem,
  type OneOffExpenseDto,
} from '@cocon/shared';
import { useAuth } from '@/auth/AuthProvider';
import { MonthlyBarChart } from '@/components/charts/MonthlyBarChart';
import { Button, Card, EmptyState, Sheet, Spinner } from '@/components/ui';
import { formatMonth } from '@/lib/format';
import { keys, useApiQuery } from '@/lib/queries';
import { useMonthParam } from '@/lib/use-month';
import { ExpenseRow } from '../expenses/ExpenseRow';
import { OneOffExpenseForm } from '../expenses/OneOffExpenseForm';
import { CategoryBreakdown } from './CategoryBreakdown';

function greeting() {
  const h = new Date().getHours();
  return h < 6 ? 'Bonne nuit 🌙' : h < 18 ? 'Hello ☀️' : 'Bonsoir 🌙';
}

function itemMeta(item: MonthSummaryItem): string {
  if (item.kind === 'oneoff') return 'Ponctuelle · ce mois-ci';
  const freq = FREQUENCY_LABELS[item.frequency!];
  if (item.frequency === 'monthly') return freq;
  return item.dueCents > 0 ? `${freq} · prélevé ce mois` : `${freq} · lissé`;
}

export function DashboardPage() {
  const { user } = useAuth();
  const { month, isCurrent, previous, next, reset } = useMonthParam();
  const { data, isLoading } = useApiQuery<MonthSummaryDto>(keys.summary(month), `/summary?month=${month}`);
  const { data: oneOffs = [] } = useApiQuery<OneOffExpenseDto[]>(keys.oneOff(month), `/expenses/oneoff?month=${month}`);
  const [sheet, setSheet] = useState<OneOffExpenseDto | 'new' | null>(null);

  return (
    <>
      <p className="text-muted">
        {greeting()} {user?.name}
      </p>
      <div className="mt-1 mb-5 flex items-center justify-between gap-2">
        <Button variant="ghost" size="icon" onClick={previous} aria-label="Mois précédent">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Button>
        <div className="text-center">
          <h1 className="text-3xl font-semibold" aria-live="polite">
            {formatMonth(month)}
          </h1>
          {!isCurrent && (
            <button type="button" onClick={reset} className="text-sm font-bold text-primary">
              Revenir à aujourd'hui
            </button>
          )}
        </div>
        <Button variant="ghost" size="icon" onClick={next} aria-label="Mois suivant">
          <ChevronRight className="size-5" aria-hidden="true" />
        </Button>
      </div>

      {isLoading || !data ? (
        <Spinner />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={month}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
          >
            <Card className="relative overflow-hidden rounded-5xl border-0 bg-gradient-to-br from-[#7b2cf5] via-[#8f3dff] to-[#9b30f0] text-white">
              <div className="absolute -top-14 -right-10 size-40 rounded-full bg-[#ff5fa2]/45" aria-hidden="true" />
              <div className="absolute -bottom-20 left-1/3 size-36 rounded-full bg-[#c8f53b]/35" aria-hidden="true" />
              <span className="animate-float absolute top-5 right-6 text-3xl" aria-hidden="true">
                ✨
              </span>
              <p className="relative text-sm font-bold">Budget du mois (lissé)</p>
              <p className="tabular relative mt-1 font-display text-5xl font-semibold">{formatCents(data.totalMonthlyCents)}</p>
              <p className="relative mt-3 inline-flex rounded-full bg-lime px-3 py-1 text-sm font-extrabold text-lime-fg">
                Réellement prélevé : <span className="tabular ml-1">{formatCents(data.totalDueCents)}</span>
              </p>
            </Card>

            {data.items.length === 0 ? (
              <EmptyState icon={<Sparkles className="size-7" />} title="Un mois tout léger 🫧">
                Aucune dépense pour ce mois. Ajoute-en une avec le bouton +.
              </EmptyState>
            ) : (
              <>
                <Card>
                  <h2 className="mb-4 text-xl font-semibold">Par catégorie</h2>
                  <CategoryBreakdown data={data.byCategory} total={data.totalMonthlyCents} />
                </Card>

                <Card>
                  <h2 className="text-xl font-semibold">Sur 6 mois</h2>
                  <MonthlyBarChart
                    label="Dépenses lissées des 6 derniers mois"
                    data={data.trend.map((t) => ({ month: t.month, value: t.cents }))}
                    highlight={month}
                    formatValue={formatCents}
                  />
                </Card>

                <Card className="p-3">
                  <h2 className="px-2 pt-1 pb-2 text-xl font-semibold">Le détail</h2>
                  <ul>
                    {data.items.map((item) => (
                      <li key={`${item.kind}-${item.id}`}>
                        <ExpenseRow
                          category={item.category}
                          label={item.label}
                          meta={itemMeta(item)}
                          amount={formatCents(item.monthlyCents)}
                          onClick={
                            item.kind === 'oneoff'
                              ? () => setSheet(oneOffs.find((o) => o.id === item.id) ?? null)
                              : undefined
                          }
                        />
                      </li>
                    ))}
                  </ul>
                </Card>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      <Button
        variant="lime"
        onClick={() => setSheet('new')}
        className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 size-15 rounded-full p-0 shadow-lg"
        aria-label={`Ajouter une dépense ponctuelle en ${formatMonth(month)}`}
      >
        <Plus className="size-7" aria-hidden="true" />
      </Button>

      <Sheet
        open={sheet !== null}
        onOpenChange={(open) => !open && setSheet(null)}
        title={sheet === 'new' ? 'Dépense du mois' : 'Modifier'}
        description="Une dépense ponctuelle, uniquement pour ce mois-ci."
      >
        {sheet && (
          <OneOffExpenseForm
            key={sheet === 'new' ? 'new' : sheet.id}
            month={month}
            expense={sheet === 'new' ? undefined : sheet}
            onDone={() => setSheet(null)}
          />
        )}
      </Sheet>
    </>
  );
}
