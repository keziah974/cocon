import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { z } from 'zod';
import { passwordSchema } from '@cocon/shared';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button, Field, PasswordInput } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useZodForm } from '@/lib/use-zod-form';
import { FormAlert } from './FormAlert';
import { PasswordStrength } from './PasswordStrength';

const formSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'Les mots de passe ne correspondent pas', path: ['confirm'] });

/** Lit le jeton dans le fragment d'URL puis l'efface de la barre d'adresse et de l'historique. */
function useResetToken(): string | null {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token'));
  useEffect(() => {
    if (window.location.hash) history.replaceState(null, '', window.location.pathname);
  }, []);
  return token;
}

export function ResetPasswordPage() {
  const token = useResetToken();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useZodForm(formSchema, { password: '', confirm: '' });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setServerError(null);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (error) {
      setServerError(errorMessage(error));
    }
  });

  return (
    <AuthLayout title="Nouveau mot de passe" subtitle="Choisis-en un tout neuf (et bien solide) ✨">
      {!token ? (
        <FormAlert message="Ce lien est incomplet. Redemande un e-mail de réinitialisation." />
      ) : done ? (
        <div className="flex flex-col gap-4">
          <FormAlert tone="success" message="C'est fait ! Tu peux te connecter avec ton nouveau mot de passe." />
          <Link to="/connexion" className="text-center font-bold text-primary">
            Se connecter
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormAlert message={serverError} />
          <Field label="Nouveau mot de passe" error={errors.password?.message}>
            <PasswordInput autoComplete="new-password" {...form.register('password')} />
          </Field>
          <PasswordStrength password={form.watch('password') ?? ''} />
          <Field label="Confirmation" error={errors.confirm?.message}>
            <PasswordInput autoComplete="new-password" {...form.register('confirm')} />
          </Field>
          <Button type="submit" size="lg" loading={isSubmitting}>
            Enregistrer
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
