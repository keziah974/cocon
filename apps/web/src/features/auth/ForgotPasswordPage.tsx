import { useState } from 'react';
import { Link } from 'react-router';
import { forgotPasswordSchema } from '@cocon/shared';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button, Field, Input } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useZodForm } from '@/lib/use-zod-form';
import { FormAlert } from './FormAlert';

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useZodForm(forgotPasswordSchema, { email: '' });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await api.post('/auth/forgot-password', values);
      setSent(true);
    } catch (error) {
      setServerError(errorMessage(error));
    }
  });

  return (
    <AuthLayout title="Mot de passe oublié" subtitle="Pas de panique, ça arrive aux meilleur·es.">
      {sent ? (
        <FormAlert
          tone="success"
          message="Si un compte existe avec cette adresse, tu vas recevoir un lien valable 30 minutes. Pense à regarder tes spams."
        />
      ) : (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormAlert message={serverError} />
          <Field label="E-mail du compte" error={errors.email?.message}>
            <Input type="email" autoComplete="email" inputMode="email" {...form.register('email')} />
          </Field>
          <Button type="submit" size="lg" loading={isSubmitting}>
            Recevoir un lien
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link to="/connexion" className="font-bold text-primary underline-offset-4 hover:underline">
          Retour à la connexion
        </Link>
      </p>
    </AuthLayout>
  );
}
