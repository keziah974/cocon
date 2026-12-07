import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';
import { Download, LogOut, Monitor, Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { changePasswordSchema, passwordSchema } from '@cocon/shared';
import { useAuth } from '@/auth/AuthProvider';
import { Button, Card, Field, PageHeader, PasswordInput, Sheet } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useApiMutation } from '@/lib/queries';
import { useTheme, type ThemePreference } from '@/lib/theme';
import { useZodForm } from '@/lib/use-zod-form';
import { useInstallPrompt } from '@/pwa/use-install-prompt';
import { PasswordStrength } from '../auth/PasswordStrength';

const passwordForm = z
  .object({ currentPassword: z.string().min(1, 'Requis'), newPassword: passwordSchema, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { message: 'Les mots de passe ne correspondent pas', path: ['confirm'] });

function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const form = useZodForm(passwordForm, { currentPassword: '', newPassword: '', confirm: '' });
  const { errors } = form.formState;
  const save = useApiMutation({
    fn: (v: z.output<typeof passwordForm>) => api.post('/auth/change-password', changePasswordSchema.parse(v)),
    success: 'Mot de passe modifié. Tes autres appareils ont été déconnectés.',
    onSuccess: onDone,
  });
  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate className="flex flex-col gap-4">
      <Field label="Mot de passe actuel" error={errors.currentPassword?.message}>
        <PasswordInput autoComplete="current-password" {...form.register('currentPassword')} />
      </Field>
      <Field label="Nouveau mot de passe" error={errors.newPassword?.message}>
        <PasswordInput autoComplete="new-password" {...form.register('newPassword')} />
      </Field>
      <PasswordStrength password={form.watch('newPassword') ?? ''} />
      <Field label="Confirmation" error={errors.confirm?.message}>
        <PasswordInput autoComplete="new-password" {...form.register('confirm')} />
      </Field>
      <Button type="submit" size="lg" loading={save.isPending}>
        Changer le mot de passe
      </Button>
    </form>
  );
}

function DeleteAccountForm() {
  const { setUser } = useAuth();
  const [password, setPassword] = useState('');
  const remove = useApiMutation({
    fn: () => api.delete('/auth/me', { password }),
    success: 'Compte supprimé. À bientôt peut-être 💜',
    onSuccess: () => setUser(null),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        remove.mutate();
      }}
      className="flex flex-col gap-4"
    >
      <p className="text-sm text-muted">
        Toutes tes dépenses, factures et données énergie seront définitivement effacées.
      </p>
      <Field label="Confirme avec ton mot de passe">
        <PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Button type="submit" variant="danger" size="lg" disabled={!password} loading={remove.isPending}>
        Supprimer définitivement
      </Button>
    </form>
  );
}

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Clair', icon: Sun },
  { value: 'dark', label: 'Sombre', icon: Moon },
  { value: 'system', label: 'Auto', icon: Monitor },
];

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { canInstall, install } = useInstallPrompt();
  const [sheet, setSheet] = useState<'password' | 'delete' | null>(null);

  if (!user) return null;
  return (
    <>
      <PageHeader title={`Salut ${user.name}`} subtitle={`${user.email} · membre depuis le ${formatDate(user.createdAt)}`} />
      <div className="flex flex-col gap-4">
        <Card>
          <h2 className="mb-3 text-xl font-semibold">Apparence</h2>
          <div role="radiogroup" aria-label="Thème" className="grid grid-cols-3 gap-2">
            {THEMES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={theme === value}
                onClick={() => setTheme(value)}
                className={`flex flex-col items-center gap-1 rounded-3xl border-2 py-3 font-bold transition ${
                  theme === value ? 'border-primary bg-primary-soft' : 'border-line'
                }`}
              >
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-2">
          <h2 className="mb-1 text-xl font-semibold">Compte</h2>
          {canInstall && (
            <Button variant="secondary" className="justify-start" onClick={install}>
              <Download className="size-4" aria-hidden="true" /> Installer l'application
            </Button>
          )}
          <Button variant="secondary" className="justify-start" onClick={() => setSheet('password')}>
            <ShieldCheck className="size-4" aria-hidden="true" /> Changer mon mot de passe
          </Button>
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="press inline-flex h-11 items-center gap-2 rounded-full bg-lime px-5 font-bold text-lime-fg"
            >
              <ShieldCheck className="size-4" aria-hidden="true" /> Espace administration
            </Link>
          )}
          <Button
            variant="ghost"
            className="justify-start"
            onClick={async () => {
              await logout();
              navigate('/connexion', { replace: true });
            }}
          >
            <LogOut className="size-4" aria-hidden="true" /> Se déconnecter
          </Button>
          <Button variant="ghost" className="justify-start text-danger" onClick={() => setSheet('delete')}>
            <Trash2 className="size-4" aria-hidden="true" /> Supprimer mon compte
          </Button>
        </Card>
      </div>

      <Sheet
        open={sheet !== null}
        onOpenChange={(open) => !open && setSheet(null)}
        title={sheet === 'delete' ? 'Supprimer mon compte' : 'Mot de passe'}
      >
        {sheet === 'password' && <ChangePasswordForm onDone={() => setSheet(null)} />}
        {sheet === 'delete' && <DeleteAccountForm />}
      </Sheet>
    </>
  );
}
