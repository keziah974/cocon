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
 * vecteur d'information (WCAG 1.4.1). Les pastilles vives sont décoratives ;
 * l'icône garde un contraste ≥ 3:1 sur sa pastille.
 */
export const CATEGORY_META: Record<Category, { icon: LucideIcon; tint: string }> = {
  housing: { icon: Home, tint: 'bg-[#e4d4ff] text-[#5b1fc0] dark:bg-[#3a2166] dark:text-[#d6bdff]' },
  energy: { icon: Zap, tint: 'bg-[#e9fcae] text-[#3d5a00] dark:bg-[#2c3a12] dark:text-[#c4ff3d]' },
  insurance: { icon: Shield, tint: 'bg-[#cdeeff] text-[#00507a] dark:bg-[#0f3049] dark:text-[#8fd8ff]' },
  subscription: { icon: Tv, tint: 'bg-[#ffd6ea] text-[#a3105a] dark:bg-[#4a1630] dark:text-[#ff9fcb]' },
  telecom: { icon: Wifi, tint: 'bg-[#c8f7ea] text-[#00604a] dark:bg-[#0d3b31] dark:text-[#7ff0cf]' },
  transport: { icon: Car, tint: 'bg-[#ffe4c2] text-[#8a4300] dark:bg-[#47290d] dark:text-[#ffc078]' },
  health: { icon: HeartPulse, tint: 'bg-[#ffd9d9] text-[#a3122a] dark:bg-[#4a1520] dark:text-[#ff9aa8]' },
  loan: { icon: Landmark, tint: 'bg-[#e6e1f0] text-[#463a5e] dark:bg-[#332a44] dark:text-[#d4cae6]' },
  savings: { icon: PiggyBank, tint: 'bg-[#fff3b0] text-[#6b5300] dark:bg-[#3f3610] dark:text-[#ffe066]' },
  other: { icon: Sparkles, tint: 'bg-[#f0e6ff] text-[#6a3fb8] dark:bg-[#2e1a4a] dark:text-[#cdb3ff]' },
};

export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }));

export function CategoryIcon({ category, size = 'md' }: { category: Category; size?: 'sm' | 'md' }) {
  const { icon: Icon, tint } = CATEGORY_META[category];
  const box = size === 'sm' ? 'size-8 rounded-xl' : 'size-11 rounded-[14px]';
  return (
    <span className={`grid shrink-0 place-items-center ${box} ${tint}`} aria-hidden="true">
      <Icon className={size === 'sm' ? 'size-4' : 'size-5'} strokeWidth={2.4} />
    </span>
  );
}
