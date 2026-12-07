import { NavLink, Outlet } from 'react-router';
import { Home, ReceiptText, UserRound, Zap, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Logo } from './Logo';

const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Mon mois', icon: Home },
  { to: '/depenses', label: 'Dépenses', icon: ReceiptText },
  { to: '/energie', label: 'Énergie', icon: Zap },
  { to: '/profil', label: 'Profil', icon: UserRound },
];

/** Gabarit mobile-first : contenu centré, barre d'onglets en bas (zone du pouce). */
export function AppShell() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-fg"
      >
        Aller au contenu
      </a>
      <header className="flex items-center gap-2.5 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <Logo className="hover-wiggle size-9" />
        <span className="font-display text-xl font-semibold">Cocon</span>
      </header>
      <main id="contenu" tabIndex={-1} className="flex-1 px-5 pt-3 pb-32 outline-none">
        <Outlet />
      </main>
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <ul className="mx-auto grid max-w-2xl grid-cols-4">
          {NAV.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 py-2.5 text-xs font-bold transition',
                    isActive ? 'text-primary-ink' : 'text-muted hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'press grid h-8 w-14 place-items-center rounded-full transition',
                        isActive && 'bg-primary-soft',
                      )}
                    >
                      <Icon className="size-5" strokeWidth={isActive ? 2.5 : 2} aria-hidden="true" />
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
