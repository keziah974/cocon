import { randomUUID } from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { fileTypeFromBuffer } from 'file-type';
import type { InvoiceDto, InvoiceExtraction } from '@cocon/shared';
import type { FastifyBaseLogger } from 'fastify';
import type { Database } from '../../db/client';
import { invoices } from '../../db/schema';
import { sha256 } from '../../lib/crypto';
import { Errors } from '../../lib/errors';
import type { FileStorage } from '../../lib/storage';
import type { ExpensesService } from '../expenses/expenses.service';
import { parseInvoiceText } from './invoice-parser';
import type { TextExtractor } from './text-extractor';

/** Liste blanche des types acceptés, vérifiés sur les octets réels (magic bytes), pas sur l'extension. */
export const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

const EMPTY_EXTRACTION: InvoiceExtraction = { amountCents: null, provider: null, category: null, label: null };

type InvoiceRow = typeof invoices.$inferSelect;

const toDto = (row: InvoiceRow): InvoiceDto => ({
  id: row.id,
  originalName: row.originalName,
  mimeType: row.mimeType,
  sizeBytes: row.sizeBytes,
  expenseId: row.expenseId,
  createdAt: row.createdAt.toISOString(),
  extracted: row.extracted,
});

/** Nettoie un nom de fichier fourni par le client avant de l'afficher ou de le renvoyer. */
export function sanitizeFileName(name: string): string {
  const cleaned = name.normalize('NFC').replace(/[^\p{L}\p{N}._ -]/gu, '_').trim().slice(0, 120);
  return cleaned || 'facture';
}

export class InvoicesService {
  constructor(
    private readonly db: Database,
    private readonly storage: FileStorage,
    private readonly extractors: TextExtractor[],
    private readonly expenses: ExpensesService,
    private readonly logger: FastifyBaseLogger,
  ) {}

  async upload(userId: string, file: { data: Buffer; filename: string }): Promise<InvoiceDto> {
    const detected = await fileTypeFromBuffer(file.data);
    if (!detected || !ALLOWED_MIME_TYPES.has(detected.mime)) {
      throw Errors.unsupportedMedia('Formats acceptés : PDF, JPEG, PNG ou WebP');
    }

    const id = randomUUID();
    const storageKey = `${userId}/${id}.${detected.ext}`;
    await this.storage.save(storageKey, file.data);

    const [row] = await this.db
      .insert(invoices)
      .values({
        id,
        userId,
        storageKey,
        originalName: sanitizeFileName(file.filename),
        mimeType: detected.mime,
        sizeBytes: file.data.length,
        sha256: sha256(file.data),
        extracted: await this.extract(detected.mime, file.data),
      })
      .returning();
    return toDto(row!);
  }

  private async extract(mimeType: string, data: Buffer): Promise<InvoiceExtraction> {
    const extractor = this.extractors.find((e) => e.supports(mimeType));
    if (!extractor) return EMPTY_EXTRACTION;
    try {
      return parseInvoiceText(await extractor.extract(data));
    } catch (err) {
      // Un PDF illisible ne doit pas bloquer l'envoi : l'utilisateur saisira à la main.
      this.logger.warn({ err }, 'Extraction de facture impossible');
      return EMPTY_EXTRACTION;
    }
  }

  async list(userId: string): Promise<InvoiceDto[]> {
    const rows = await this.db
      .select()
      .from(invoices)
      .where(eq(invoices.userId, userId))
      .orderBy(desc(invoices.createdAt));
    return rows.map(toDto);
  }

  private async findOwned(userId: string, id: string): Promise<InvoiceRow> {
    const row = await this.db.query.invoices.findFirst({
      where: and(eq(invoices.id, id), eq(invoices.userId, userId)),
    });
    if (!row) throw Errors.notFound('Facture introuvable');
    return row;
  }

  async download(userId: string, id: string): Promise<{ row: InvoiceRow; data: Buffer }> {
    const row = await this.findOwned(userId, id);
    return { row, data: await this.storage.read(row.storageKey) };
  }

  async attach(userId: string, id: string, expenseId: string | null): Promise<InvoiceDto> {
    await this.findOwned(userId, id);
    if (expenseId) await this.expenses.assertOwnsRecurring(userId, expenseId);
    const [row] = await this.db
      .update(invoices)
      .set({ expenseId })
      .where(and(eq(invoices.id, id), eq(invoices.userId, userId)))
      .returning();
    return toDto(row!);
  }

  async delete(userId: string, id: string): Promise<void> {
    const row = await this.findOwned(userId, id);
    await this.db.delete(invoices).where(eq(invoices.id, row.id));
    await this.storage.delete(row.storageKey);
  }
}
