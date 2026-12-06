import type { Category } from './domain/categories';
import type { Frequency } from './domain/frequency';
import type { Role } from './schemas/admin';
import type { EnergyProviderId } from './schemas/energy';

/** Contrats de réponse de l'API (DTO), partagés avec le front. */
export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: Role;
  onboardingDone: boolean;
  createdAt: string;
}

export interface AdminUserDto extends UserDto {
  isActive: boolean;
  lastLoginAt: string | null;
  expenseCount: number;
}

export interface RecurringExpenseDto {
  id: string;
  label: string;
  category: Category;
  amountCents: number;
  frequency: Frequency;
  startMonth: string;
  endMonth: string | null;
  provider: string | null;
  notes: string | null;
  invoiceCount: number;
}

export interface OneOffExpenseDto {
  id: string;
  label: string;
  category: Category;
  amountCents: number;
  month: string;
  notes: string | null;
}

export interface MonthSummaryItem {
  id: string;
  kind: 'recurring' | 'oneoff';
  label: string;
  category: Category;
  /** Montant lissé sur le mois. */
  monthlyCents: number;
  /** Montant réellement prélevé ce mois-ci (0 si pas d'échéance). */
  dueCents: number;
  frequency: Frequency | null;
}

export interface MonthSummaryDto {
  month: string;
  totalMonthlyCents: number;
  totalDueCents: number;
  byCategory: { category: Category; cents: number }[];
  items: MonthSummaryItem[];
  trend: { month: string; cents: number }[];
}

export interface InvoiceDto {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  expenseId: string | null;
  createdAt: string;
  extracted: InvoiceExtraction;
}

export interface InvoiceExtraction {
  amountCents: number | null;
  provider: string | null;
  category: Category | null;
  label: string | null;
}

export interface EnergyStatusDto {
  provider: EnergyProviderId | null;
  prm: string | null;
  kwhPriceEuro: number | null;
  lastSyncAt: string | null;
}

export interface EnergyConsumptionDto {
  days: { date: string; kwh: number }[];
  monthTotals: { month: string; kwh: number; estimatedCents: number }[];
}

export interface AuditLogDto {
  id: string;
  action: string;
  actorEmail: string | null;
  targetId: string | null;
  ip: string | null;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
