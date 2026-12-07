/** Indicateur simple et lisible : longueur + variété. Le texte accompagne toujours la jauge. */
export function passwordScore(password: string): 0 | 1 | 2 | 3 {
  if (password.length < 12) return 0;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^\w]/].filter((r) => r.test(password)).length;
  if (password.length >= 16 && variety >= 3) return 3;
  if (password.length >= 14 || variety >= 3) return 2;
  return 1;
}

const LABELS = ['Trop court', 'Correct', 'Solide', 'Excellent'] as const;

export function PasswordStrength({ password }: { password: string }) {
  const score = passwordScore(password);
  return (
    <div className="flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${score >= i ? 'bg-primary' : 'bg-line'}`} />
        ))}
      </div>
      <span className="text-xs font-bold text-muted">{LABELS[score]}</span>
    </div>
  );
}
