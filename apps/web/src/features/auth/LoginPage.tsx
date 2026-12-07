import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { loginSchema, type UserDto } from '@cocon/shared';
import { useAuth } from '@/auth/AuthProvider';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button, Field, Input, PasswordInput } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useZodForm } from '@/lib/use-zod-form';
import { FormAlert } from './FormAlert';

export function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useZodForm(loginSchema, { email: '', password: '' });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      setUser(await api.post<UserDto>('/auth/login', values));
      navigate((location.state as { from?: string } | null)?.from ?? '/', { replace: true });
    } catch (error) {
      setServerError(errorMessage(error));
    }
  });

  return (
    <AuthLayout title="Coucou, re ! 💜" subtitle="Tes dépenses t'attendent bien rangées.">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <FormAlert message={serverError} />
        <Field label="E-mail" error={errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...form.register('email')} />
        </Field>
        <Field label="Mot de passe" error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...form.register('password')} />
        </Field>
        <Link to="/mot-de-passe-oublie" className="self-end text-sm font-bold text-primary underline-offset-4 hover:underline">
          Mot de passe oublié ?
        </Link>
        <Button type="submit" size="lg" loading={isSubmitting}>
          Se connecter
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Pas encore de compte ?{' '}
        <Link to="/inscription" className="font-bold text-primary underline-offset-4 hover:underline">
          Créer mon cocon
        </Link>
      </p>
    </AuthLayout>
  );
}
