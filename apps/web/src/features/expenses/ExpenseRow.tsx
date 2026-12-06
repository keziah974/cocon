import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import type { Category } from '@cocon/shared';
import { CategoryIcon } from '@/lib/categories';

interface Props {
  category: Category;
  label: string;
  meta: ReactNode;
  amount: ReactNode;
  onClick?: () => void;
}

/** Ligne de dépense réutilisée partout (tableau de bord, liste, onboarding). */
export function ExpenseRow({ category, label, meta, amount, onClick }: Props) {
  const content = (
    <>
      <CategoryIcon category={category} />
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-bold">{label}</span>
        <span className="block truncate text-sm text-muted">{meta}</span>
      </span>
      <span className="tabular text-right font-bold">{amount}</span>
      {onClick && <ChevronRight className="size-4 text-muted" aria-hidden="true" />}
    </>
  );
  const className = 'flex w-full items-center gap-3 rounded-3xl px-2 py-2.5 transition';
  return onClick ? (
    <button type="button" onClick={onClick} className={`${className} hover:bg-surface-2`}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
