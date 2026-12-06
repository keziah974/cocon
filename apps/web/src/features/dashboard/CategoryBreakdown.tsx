import { CATEGORY_LABELS, formatCents, type Category } from '@cocon/shared';
import { CategoryIcon } from '@/lib/categories';

/**
 * Répartition par catégorie en barres horizontales : une seule teinte (magnitude),
 * l'identité est portée par l'icône et le libellé, jamais par la couleur seule.
 */
export function CategoryBreakdown({ data, total }: { data: { category: Category; cents: number }[]; total: number }) {
  const max = Math.max(...data.map((d) => d.cents), 1);
  return (
    <ul className="flex flex-col gap-3">
      {data.map(({ category, cents }) => {
        const share = total > 0 ? Math.round((cents / total) * 100) : 0;
        return (
          <li key={category} className="flex items-center gap-3">
            <CategoryIcon category={category} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-bold">{CATEGORY_LABELS[category]}</span>
                <span className="tabular shrink-0 text-muted">
                  <span className="font-bold text-ink">{formatCents(cents)}</span> · {share} %
                </span>
              </div>
              <div className="h-2 rounded-full bg-surface-2" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500"
                  style={{ width: `${Math.max((cents / max) * 100, 3)}%` }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
