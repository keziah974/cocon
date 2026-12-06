import {
  Car,
  HeartPulse,
  Home,
  Landmark,
  PiggyBank,
  Shield,
  Sparkles,
  Tv,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_LABELS, type Category } from '@cocon/shared';

/**
 * Chaque catégorie a une icône ET un libellé : la couleur n'est jamais le seul
 * vecteur d'information (WCAG 1.4.1). Les teintes de fond sont décoratives.
 */
export const CATEGORY_META: Record<Category, { icon: LucideIcon; tint: string }> = {
  housing: { icon: Home, tint: 'bg-[#f3dfcf] text-[#7a3b1f] dark:bg-[#4a3026] dark:text-[#f3c9ad]' },
  energy: { icon: Zap, tint: 'bg-[#f6e7c1] text-[#6e4f00] dark:bg-[#463a1d] dark:text-[#f2d68a]' },
  insurance: { icon: Shield, tint: 'bg-[#dfe6f0] text-[#2f4a6b] dark:bg-[#26323f] dark:text-[#b9cde6]' },
  subscription: { icon: Tv, tint: 'bg-[#efdbe6] text-[#6d2f4f] dark:bg-[#43283a] dark:text-[#ebbfd6]' },
  telecom: { icon: Wifi, tint: 'bg-[#dbeae6] text-[#245247] dark:bg-[#233a34] dark:text-[#a9d6c9]' },
  transport: { icon: Car, tint: 'bg-[#e6e0f2] text-[#45367a] dark:bg-[#312a45] dark:text-[#cbbff0]' },
  health: { icon: HeartPulse, tint: 'bg-[#f6dcdc] text-[#7d2a2a] dark:bg-[#472727] dark:text-[#f0b9b9]' },
  loan: { icon: Landmark, tint: 'bg-[#e8e2d9] text-[#4f4334] dark:bg-[#3b342b] dark:text-[#ddd0bd]' },
  savings: { icon: PiggyBank, tint: 'bg-[#dfe9dc] text-[#35552f] dark:bg-[#2f3a2d] dark:text-[#b8d6b3]' },
  other: { icon: Sparkles, tint: 'bg-[#ece6df] text-[#54483f] dark:bg-[#3a322d] dark:text-[#d8cbc0]' },
};

export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }));

export function CategoryIcon({ category, size = 'md' }: { category: Category; size?: 'sm' | 'md' }) {
  const { icon: Icon, tint } = CATEGORY_META[category];
  const box = size === 'sm' ? 'size-8 rounded-xl' : 'size-11 rounded-2xl';
  return (
    <span className={`grid shrink-0 place-items-center ${box} ${tint}`} aria-hidden="true">
      <Icon className={size === 'sm' ? 'size-4' : 'size-5'} strokeWidth={2.2} />
    </span>
  );
}
