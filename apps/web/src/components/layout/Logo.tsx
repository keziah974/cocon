export function Logo({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="var(--primary)" />
      <path d="M16 34 32 20l16 14v14a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2z" fill="var(--bg)" />
      <path
        d="M32 44c-5-3.4-8-6.2-8-9.4a4 4 0 0 1 8-1.2 4 4 0 0 1 8 1.2c0 3.2-3 6-8 9.4z"
        fill="var(--primary)"
      />
    </svg>
  );
}
