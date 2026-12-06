import { and, asc, eq, sql } from 'drizzle-orm';
import type {
  OneOffExpenseDto,
  OneOffExpenseInput,
  RecurringExpenseDto,
  RecurringExpenseInput,
} from '@cocon/shared';
import type { Database } from '../../db/client';
import { invoices, oneOffExpenses, recurringExpenses } from '../../db/schema';
import { Errors } from '../../lib/errors';

type RecurringRow = typeof recurringExpenses.$inferSelect;
type OneOffRow = typeof oneOffExpenses.$inferSelect;

const toRecurringDto = (row: RecurringRow, invoiceCount = 0): RecurringExpenseDto => ({
  id: row.id,
  label: row.label,
  category: row.category,
  amountCents: row.amountCents,
  frequency: row.frequency,
  startMonth: row.startMonth,
  endMonth: row.endMonth,
  provider: row.provider,
  notes: row.notes,
  invoiceCount,
});

const toOneOffDto = (row: OneOffRow): OneOffExpenseDto => ({
  id: row.id,
  label: row.label,
  category: row.category,
  amountCents: row.amountCents,
  month: row.month,
  notes: row.notes,
});

/**
 * Toutes les requêtes filtrent sur `userId` : un utilisateur ne peut jamais lire ni
 * modifier la ressource d'un autre en devinant un identifiant (OWASP A01 / IDOR).
 */
export class ExpensesService {
  constructor(private readonly db: Database) {}

  async listRecurring(userId: string): Promise<RecurringExpenseDto[]> {
    const rows = await this.db
      .select({
        expense: recurringExpenses,
        invoiceCount: sql<number>`(select count(*)::int from ${invoices} where ${invoices.expenseId} = ${recurringExpenses.id})`,
      })
      .from(recurringExpenses)
      .where(eq(recurringExpenses.userId, userId))
      .orderBy(asc(recurringExpenses.category), asc(recurringExpenses.label));
    return rows.map((r) => toRecurringDto(r.expense, r.invoiceCount));
  }

  async listRecurringRows(userId: string): Promise<RecurringRow[]> {
    return this.db.select().from(recurringExpenses).where(eq(recurringExpenses.userId, userId));
  }

  async createRecurring(userId: string, input: RecurringExpenseInput): Promise<RecurringExpenseDto> {
    const [row] = await this.db
      .insert(recurringExpenses)
      .values({ ...input, userId })
      .returning();
    return toRecurringDto(row!);
  }

  async updateRecurring(userId: string, id: string, input: RecurringExpenseInput): Promise<RecurringExpenseDto> {
    const [row] = await this.db
      .update(recurringExpenses)
      .set({ ...input, endMonth: input.endMonth ?? null, provider: input.provider ?? null, notes: input.notes ?? null })
      .where(and(eq(recurringExpenses.id, id), eq(recurringExpenses.userId, userId)))
      .returning();
    if (!row) throw Errors.notFound('Dépense introuvable');
    return toRecurringDto(row);
  }

  async deleteRecurring(userId: string, id: string): Promise<void> {
    const deleted = await this.db
      .delete(recurringExpenses)
      .where(and(eq(recurringExpenses.id, id), eq(recurringExpenses.userId, userId)))
      .returning({ id: recurringExpenses.id });
    if (deleted.length === 0) throw Errors.notFound('Dépense introuvable');
  }

  async assertOwnsRecurring(userId: string, id: string): Promise<void> {
    const row = await this.db.query.recurringExpenses.findFirst({
      where: and(eq(recurringExpenses.id, id), eq(recurringExpenses.userId, userId)),
      columns: { id: true },
    });
    if (!row) throw Errors.notFound('Dépense introuvable');
  }

  async listOneOff(userId: string, month?: string): Promise<OneOffExpenseDto[]> {
    const condition = month
      ? and(eq(oneOffExpenses.userId, userId), eq(oneOffExpenses.month, month))
      : eq(oneOffExpenses.userId, userId);
    const rows = await this.db.select().from(oneOffExpenses).where(condition).orderBy(asc(oneOffExpenses.createdAt));
    return rows.map(toOneOffDto);
  }

  async listOneOffBetween(userId: string, from: string, to: string): Promise<OneOffRow[]> {
    return this.db
      .select()
      .from(oneOffExpenses)
      .where(
        and(
          eq(oneOffExpenses.userId, userId),
          sql`${oneOffExpenses.month} between ${from} and ${to}`,
        ),
      );
  }

  async createOneOff(userId: string, input: OneOffExpenseInput): Promise<OneOffExpenseDto> {
    const [row] = await this.db.insert(oneOffExpenses).values({ ...input, userId }).returning();
    return toOneOffDto(row!);
  }

  async updateOneOff(userId: string, id: string, input: OneOffExpenseInput): Promise<OneOffExpenseDto> {
    const [row] = await this.db
      .update(oneOffExpenses)
      .set({ ...input, notes: input.notes ?? null })
      .where(and(eq(oneOffExpenses.id, id), eq(oneOffExpenses.userId, userId)))
      .returning();
    if (!row) throw Errors.notFound('Dépense introuvable');
    return toOneOffDto(row);
  }

  async deleteOneOff(userId: string, id: string): Promise<void> {
    const deleted = await this.db
      .delete(oneOffExpenses)
      .where(and(eq(oneOffExpenses.id, id), eq(oneOffExpenses.userId, userId)))
      .returning({ id: oneOffExpenses.id });
    if (deleted.length === 0) throw Errors.notFound('Dépense introuvable');
  }
}
