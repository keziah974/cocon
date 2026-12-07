import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { registerSchema, type UserDto } from '@cocon/shared';
import { useAuth } from '@/auth/AuthProvider';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button, Field, Input, PasswordInput } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { applyServerErrors, useZodForm } from '@/lib/use-zod-form';
import { FormAlert } from './FormAlert';
import { PasswordStrength } from './PasswordStrength';

export function RegisterPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useZodForm(registerSchema, { name: '', email: '', password: '' });
  const { errors, isSubmitting } = form.formState;
  const password = form.watch('password') ?? '';

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      setUser(await api.post<UserDto>('/auth/register', values));
      navigate('/bienvenue', { replace: true });
    } catch (error) {
      if (!applyServerErrors(form.setError, error)) setServerError(errorMessage(error));
    }
  });

  return (
    <AuthLayout title="Crée ton cocon ✨" subtitle="Toutes tes dépenses récurrentes, enfin rangées au même endroit.">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={serverError} />
        <Field label="Prénom" error={errors.name?.message}>
          <Input autoComplete="given-name" {...form.register('name')} />
        </Field>
        <Field label="E-mail" error={errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...form.register('email')} />
        </Field>
        <Field
          label="Mot de passe"
          error={errors.password?.message}
          hint="12 caractères minimum. Astuce : une petite phrase est plus solide et plus facile à retenir."
        >
          <PasswordInput autoComplete="new-password" {...form.register('password')} />
        </Field>
        <PasswordStrength password={password} />
        <Button type="submit" size="lg" loading={isSubmitting}>
          Créer mon compte
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Déjà inscrit·e ?{' '}
        <Link to="/connexion" className="font-bold text-primary underline-offset-4 hover:underline">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
