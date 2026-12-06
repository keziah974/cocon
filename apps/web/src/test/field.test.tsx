import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Field, Input } from '@/components/ui';

describe('<Field>', () => {
  it('relie libellé, contrôle et message d’erreur (accessibilité)', () => {
    render(
      <Field label="E-mail" error="Adresse invalide">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText('E-mail');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Adresse invalide');
    expect(screen.getByRole('alert')).toHaveTextContent('Adresse invalide');
  });
});
