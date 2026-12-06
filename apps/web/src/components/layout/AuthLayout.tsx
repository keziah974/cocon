import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Logo } from './Logo';

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo className="mb-4 size-16" />
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
        </div>
        <div className="rounded-4xl border border-line/70 bg-surface p-6 shadow-cozy">{children}</div>
      </motion.div>
    </main>
  );
}
