import { cn } from '@/lib/cn';

/** Étoile scintillante décorative (SVG maison, pour ne pas dépendre du rendu des émojis). */
export function Twinkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn('drop-shadow-[0_2px_6px_rgba(33,16,61,0.25)]', className)} aria-hidden="true">
      <path
        d="M24 3c1.6 9.4 4.6 15.4 21 21-16.4 5.6-19.4 11.6-21 21-1.6-9.4-4.6-15.4-21-21 16.4-5.6 19.4-11.6 21-21Z"
        fill="#c8f53b"
      />
      <path d="M40 4c.5 3 1.5 4.5 5 6-3.5 1.5-4.5 3-5 6-.5-3-1.5-4.5-5-6 3.5-1.5 4.5-3 5-6Z" fill="#ff8fc0" />
      <circle cx="9" cy="40" r="2.2" fill="#ffffff" opacity="0.85" />
    </svg>
  );
}
