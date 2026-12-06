import { useSearchParams } from 'react-router';
import { MONTH_REGEX, addMonths, toMonthKey } from '@cocon/shared';

/** Mois courant stocké dans l'URL (?mois=2026-03) : partageable et compatible bouton retour. */
export function useMonthParam() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('mois');
  const current = toMonthKey(new Date());
  const month = raw && MONTH_REGEX.test(raw) ? raw : current;

  const setMonth = (next: string) =>
    setParams((p) => {
      p.set('mois', next);
      return p;
    });

  return {
    month,
    isCurrent: month === current,
    previous: () => setMonth(addMonths(month, -1)),
    next: () => setMonth(addMonths(month, 1)),
    reset: () => setMonth(current),
  };
}
