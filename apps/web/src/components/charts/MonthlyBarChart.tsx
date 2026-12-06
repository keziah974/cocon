import { useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, type TooltipContentProps } from 'recharts';
import { formatMonth, formatShortMonth } from '@/lib/format';

export interface MonthlyPoint {
  month: string;
  value: number;
}

interface Props {
  data: MonthlyPoint[];
  /** Mois mis en avant (barre pleine), les autres sont atténués. */
  highlight?: string;
  formatValue: (value: number) => string;
  /** Titre lu par les lecteurs d'écran et utilisé pour le tableau alternatif. */
  label: string;
}

function ChartTooltip({ active, payload, formatValue }: TooltipContentProps<number, string> & { formatValue: Props['formatValue'] }) {
  const point = payload?.[0]?.payload as MonthlyPoint | undefined;
  if (!active || !point) return null;
  return (
    <div className="rounded-2xl border border-line bg-surface px-3 py-2 text-sm shadow-cozy">
      <p className="text-muted">{formatMonth(point.month)}</p>
      <p className="tabular font-bold">{formatValue(point.value)}</p>
    </div>
  );
}

/**
 * Série unique → une seule teinte, sans légende ; le mois courant est mis en avant.
 * Infobulle au survol/toucher, et vue tableau équivalente pour l'accessibilité.
 */
export function MonthlyBarChart({ data, highlight, formatValue, label }: Props) {
  const [showTable, setShowTable] = useState(false);

  return (
    <figure>
      <div className="mb-1 flex justify-end">
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="rounded-full px-3 py-1 text-xs font-bold text-muted hover:bg-surface-2 hover:text-ink"
          aria-pressed={showTable}
        >
          {showTable ? 'Voir le graphique' : 'Voir en tableau'}
        </button>
      </div>
      {showTable ? (
        <table className="w-full text-sm">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="py-1 font-bold">Mois</th>
              <th scope="col" className="py-1 text-right font-bold">Montant</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month} className="border-t border-line/60">
                <th scope="row" className="py-1.5 text-left font-semibold">{formatMonth(d.month)}</th>
                <td className="tabular py-1.5 text-right">{formatValue(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div role="img" aria-label={`${label} : ${data.map((d) => `${formatMonth(d.month)} ${formatValue(d.value)}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap="22%">
              <XAxis
                dataKey="month"
                tickFormatter={formatShortMonth}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--muted)', fontSize: 12, fontWeight: 700 }}
              />
              <Tooltip
                cursor={{ fill: 'var(--surface-2)', radius: 12 }}
                content={(props) => <ChartTooltip {...(props as TooltipContentProps<number, string>)} formatValue={formatValue} />}
              />
              <Bar dataKey="value" radius={[10, 10, 4, 4]} isAnimationActive={false}>
                {data.map((d) => (
                  <Cell
                    key={d.month}
                    fill="var(--primary)"
                    fillOpacity={!highlight || d.month === highlight ? 1 : 0.35}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </figure>
  );
}
