import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-4xl border border-line/70 bg-surface p-5 shadow-cozy', className)} {...props} />;
}
