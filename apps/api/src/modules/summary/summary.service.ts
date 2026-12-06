import {
  CATEGORIES,
  isActiveInMonth,
  isDueInMonth,
  lastMonths,
  monthlyEquivalentCents,
  type Category,
  type MonthSummaryDto,
  type MonthSummaryItem,
} from '@cocon/shared';
import type { ExpensesService } from '../expenses/expenses.service';

const TREND_MONTHS = 6;

/** Agrège dépenses récurrentes + ponctuelles en une vue mensuelle (lecture seule). */
export class SummaryService {
  constructor(private readonly expenses: ExpensesService) {}

  async forMonth(userId: string, month: string): Promise<MonthSummaryDto> {
    const months = lastMonths(month, TREND_MONTHS);
    const [recurring, oneOffs] = await Promise.all([
      this.expenses.listRecurringRows(userId),
      this.expenses.listOneOffBetween(userId, months[0]!, month),
    ]);

    const items: MonthSummaryItem[] = [
      ...recurring
        .filter((e) => isActiveInMonth(e, month))
        .map((e) => ({
          id: e.id,
          kind: 'recurring' as const,
          label: e.label,
          category: e.category,
          monthlyCents: monthlyEquivalentCents(e),
          dueCents: isDueInMonth(e, month) ? e.amountCents : 0,
          frequency: e.frequency,
        })),
      ...oneOffs
        .filter((e) => e.month === month)
        .map((e) => ({
          id: e.id,
          kind: 'oneoff' as const,
          label: e.label,
          category: e.category,
          monthlyCents: e.amountCents,
          dueCents: e.amountCents,
          frequency: null,
        })),
    ].sort((a, b) => b.monthlyCents - a.monthlyCents);

    const totals = new Map<Category, number>();
    for (const item of items) totals.set(item.category, (totals.get(item.category) ?? 0) + item.monthlyCents);

    const trend = months.map((m) => ({
      month: m,
      cents:
        recurring.filter((e) => isActiveInMonth(e, m)).reduce((sum, e) => sum + monthlyEquivalentCents(e), 0) +
        oneOffs.filter((e) => e.month === m).reduce((sum, e) => sum + e.amountCents, 0),
    }));

    return {
      month,
      totalMonthlyCents: items.reduce((s, i) => s + i.monthlyCents, 0),
      totalDueCents: items.reduce((s, i) => s + i.dueCents, 0),
      byCategory: CATEGORIES.filter((c) => totals.has(c))
        .map((category) => ({ category, cents: totals.get(category)! }))
        .sort((a, b) => b.cents - a.cents),
      items,
      trend,
    };
  }
}
