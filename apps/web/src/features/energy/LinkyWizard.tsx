import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ExternalLink, KeyRound, PartyPopper, Receipt, UserRoundCheck, Zap } from 'lucide-react';
import { prmSchema, type EnergyStatusDto } from '@cocon/shared';
import { Button, Field, Input, PasswordInput } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useApiMutation } from '@/lib/queries';
import { useZodForm } from '@/lib/use-zod-form';
import { FormAlert } from '../auth/FormAlert';
import { ENERGY_KEYS } from './keys';

const priceField = z
  .string()
  .trim()
  .refine((v) => /^\d+([.,]\d{1,5})?$/.test(v) && Number(v.replace(',', '.')) <= 5, 'Ex. 0,1952')
  .transform((v) => Number(v.replace(',', '.')));

const wizardSchema = z.object({
  prm: z.string().trim().pipe(prmSchema),
  hasEnedisAccount: z.boolean().refine(Boolean, 'Coche la case quand ton compte Enedis est prêt'),
  token: z.string().trim().min(20, 'Cette clé semble trop courte : copie-la en entier'),
  price: priceField,
});
type WizardInput = z.input<typeof wizardSchema>;

const ExtLink = ({ href, children }: { href: string; children: string }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex items-center gap-1 font-bold text-primary-ink underline underline-offset-4"
  >
    {children} <ExternalLink className="size-3.5" aria-hidden="true" />
    <span className="sr-only">(nouvel onglet)</span>
  </a>
);

const Tip = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-3xl bg-surface-2 px-4 py-3 text-sm text-muted">{children}</div>
);

/** Étapes du tutoriel : chacune valide uniquement ses propres champs avant de continuer. */
const STEPS: { title: string; icon: typeof Zap; fields: (keyof WizardInput)[] }[] = [
  { title: 'Ton numéro PRM', icon: Zap, fields: ['prm'] },
  { title: 'Ton compte Enedis', icon: UserRoundCheck, fields: ['hasEnedisAccount'] },
  { title: 'Ta clé personnelle', icon: KeyRound, fields: ['token'] },
  { title: 'Ton prix du kWh', icon: Receipt, fields: ['price'] },
];

interface Props {
  /** Pour mettre à jour la clé d'un compteur déjà connecté. */
  current?: EnergyStatusDto;
  onDone?: () => void;
}

/**
 * Tutoriel pas à pas pour connecter SON compteur Linky : chaque compte Cocon
 * renseigne sa propre clé, stockée chiffrée et jamais réaffichée.
 */
export function LinkyWizard({ current, onDone }: Props) {
  const isUpdate = !!current?.prm;
  const [step, setStep] = useState(isUpdate ? 2 : 0);
  const [direction, setDirection] = useState(1);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // À chaque changement d'étape : on remonte en haut du tutoriel pour lire la consigne.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);

  const form = useZodForm(wizardSchema, {
    prm: current?.prm ?? '',
    hasEnedisAccount: isUpdate,
    token: '',
    price: current?.kwhPriceEuro ? String(current.kwhPriceEuro).replace('.', ',') : '0,1952',
  });
  const { errors } = form.formState;

  /**
   * Une fois une erreur affichée, on revalide à chaque frappe : le message disparaît
   * pendant la saisie et le bouton ne « saute » pas sous le doigt au moment du tap.
   */
  const field = (name: keyof WizardInput) =>
    form.register(name, { onChange: () => form.formState.errors[name] && void form.trigger(name) });

  const connect = useApiMutation({
    fn: (v: z.output<typeof wizardSchema>) =>
      api.put<EnergyStatusDto>('/energy/settings', {
        provider: 'conso-api',
        prm: v.prm,
        token: v.token,
        kwhPriceEuro: v.price,
      }),
    invalidate: ENERGY_KEYS,
    onSuccess: () => {
      setDone(true);
      void api.post('/energy/sync').catch(() => undefined);
    },
  });

  const go = async (delta: number) => {
    if (delta > 0 && !(await form.trigger(STEPS[step]!.fields))) return;
    setDirection(delta);
    setStep((s) => s + delta);
  };

  const submit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      await connect.mutateAsync(values);
    } catch (error) {
      // Clé refusée : on renvoie directement à l'étape de la clé.
      setServerError(errorMessage(error));
    }
  });

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
        <span className="grid size-16 place-items-center rounded-full bg-lime text-lime-fg">
          <PartyPopper className="size-8" aria-hidden="true" />
        </span>
        <h3 className="text-2xl">{isUpdate ? 'Clé mise à jour !' : 'Ton Linky est connecté !'}</h3>
        <p className="text-muted">On récupère ton historique (jusqu'à 1 an). Ça peut prendre quelques secondes.</p>
        {onDone && (
          <Button size="lg" onClick={onDone}>
            Voir ma consommation
          </Button>
        )}
      </div>
    );
  }

  const { title, icon: Icon } = STEPS[step]!;
  const isLast = step === STEPS.length - 1;

  return (
    <form onSubmit={(e) => (isLast ? void submit(e) : (e.preventDefault(), void go(1)))} noValidate>
      {/* Progression */}
      <ol className="mb-5 flex items-center gap-2" aria-label="Progression du tutoriel">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex-1" aria-current={i === step ? 'step' : undefined}>
            <span
              className={`block h-2 rounded-full transition-colors ${i < step ? 'bg-lime' : i === step ? 'bg-primary' : 'bg-line'}`}
              aria-hidden="true"
            />
            <span className="sr-only">
              Étape {i + 1} : {s.title} {i < step ? '(faite)' : i === step ? '(en cours)' : ''}
            </span>
          </li>
        ))}
      </ol>

      <div ref={topRef} className="mb-4 flex scroll-mt-6 items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-ink" aria-hidden="true">
          <Icon className="size-6" />
        </span>
        <div>
          <p className="text-xs font-extrabold tracking-wide text-muted uppercase">
            Étape {step + 1} sur {STEPS.length}
          </p>
          <h3 className="text-xl" aria-live="polite">
            {title}
          </h3>
        </div>
      </div>

      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 30 * direction }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 * direction }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className="flex flex-col gap-4"
        >
          {step === 0 && (
            <>
              <p>
                Le <strong>PRM</strong> (Point Référence Mesure) est l'identifiant unique de ton compteur. Il fait{' '}
                <strong>14 chiffres</strong>.
              </p>
              <Tip>
                <p className="mb-1 font-bold text-ink">Où le trouver ?</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Sur ta facture d'électricité (« PRM » ou « Point de livraison / PDL »).</li>
                  <li>Sur ton Linky : appuie plusieurs fois sur la touche « + » jusqu'à « NUMERO PRM ».</li>
                  <li>Dans ton espace client Enedis.</li>
                </ul>
              </Tip>
              <Field label="Numéro PRM" error={errors.prm?.message}>
                <Input inputMode="numeric" autoComplete="off" maxLength={14} placeholder="12345678901234" {...field('prm')} />
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              <p>
                Tes données de consommation appartiennent à toi seul·e. Pour les partager, il te faut un{' '}
                <strong>compte particulier Enedis</strong> relié à ton compteur.
              </p>
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Crée ou ouvre ton compte sur <ExtLink href="https://mon-compte-particulier.enedis.fr">mon-compte-particulier.enedis.fr</ExtLink>.
                </li>
                <li>Ajoute ton compteur avec ton PRM s'il n'apparaît pas encore.</li>
              </ol>
              <Tip>C'est gratuit et ça prend environ 5 minutes. Garde l'onglet ouvert pour l'étape suivante.</Tip>
              <label className="flex cursor-pointer items-start gap-3 rounded-3xl border-2 border-line p-4 has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
                <input type="checkbox" className="mt-1 size-5 accent-[var(--primary)]" {...field('hasEnedisAccount')} />
                <span className="font-bold">Mon compte Enedis est prêt et mon compteur y apparaît</span>
              </label>
              {errors.hasEnedisAccount && (
                <p className="text-sm font-semibold text-danger" role="alert">
                  {errors.hasEnedisAccount.message}
                </p>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <p>
                Cocon passe par <strong>Conso API</strong>, un service gratuit qui transmet ta consommation Linky une fois
                que tu as donné ton accord à Enedis.
              </p>
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Va sur <ExtLink href="https://conso.boris.sh">conso.boris.sh</ExtLink> et lance la demande d'accès.
                </li>
                <li>Connecte-toi avec ton compte Enedis et accepte le partage de tes données de consommation.</li>
                <li>Copie la clé (token) affichée à la fin, en entier.</li>
              </ol>
              <Field
                label="Ta clé personnelle"
                error={errors.token?.message}
                hint="Elle est propre à ton compte Cocon, chiffrée sur nos serveurs et jamais réaffichée."
              >
                <PasswordInput autoComplete="off" spellCheck={false} placeholder="Colle ta clé ici" {...field('token')} />
              </Field>
              <Tip>Tu peux retirer ton accord à tout moment depuis ton espace Enedis : la clé cessera alors de fonctionner.</Tip>
            </>
          )}

          {step === 3 && (
            <>
              <p>Pour estimer ce que te coûte ta consommation, indique le prix du kWh de ton contrat.</p>
              <Tip>
                Tu le trouves sur ta facture, dans le détail de la consommation (« prix unitaire du kWh TTC »). En heures
                pleines / creuses, mets une moyenne.
              </Tip>
              <Field label="Prix du kWh (€ TTC)" error={errors.price?.message}>
                <Input inputMode="decimal" {...field('price')} />
              </Field>
              <FormAlert message={serverError} />
              {serverError && (
                <Button variant="secondary" onClick={() => setStep(2)}>
                  Corriger ma clé ou mon PRM
                </Button>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex gap-3">
        {step > (isUpdate ? 2 : 0) && (
          <Button variant="secondary" size="icon" onClick={() => void go(-1)} aria-label="Étape précédente">
            <ArrowLeft className="size-5" aria-hidden="true" />
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1" loading={connect.isPending}>
          {isLast ? (isUpdate ? 'Mettre à jour ma clé' : 'Connecter mon Linky') : 'Continuer'}
          {!isLast && <ArrowRight className="size-5" aria-hidden="true" />}
        </Button>
      </div>
    </form>
  );
}
