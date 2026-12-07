import { HelpCircle } from 'lucide-react';

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Chaque membre de la famille doit-il avoir sa propre clé ?',
    a: "Oui : chaque compte Cocon renseigne sa propre clé et son propre PRM. Deux comptes peuvent suivre le même compteur, chacun avec sa clé.",
  },
  {
    q: 'Est-ce que ma clé est en sécurité ?',
    a: "Elle est chiffrée (AES-256) dès sa réception et n'est plus jamais affichée, ni à toi ni aux administrateurs. Elle sert seulement à lire ta consommation, pas à modifier ton contrat.",
  },
  {
    q: "Ma synchronisation ne marche plus, que faire ?",
    a: "Ta clé a peut-être expiré ou ton accord Enedis a été retiré. Refais l'étape Conso API puis utilise « Mettre à jour ma clé » : ton historique est conservé.",
  },
  {
    q: "Je n'ai pas de Linky",
    a: 'Choisis « Relevés manuels » : note l\'index de ton compteur de temps en temps, Cocon calcule ta consommation entre deux relevés.',
  },
  {
    q: 'Pourquoi les données ont un jour de retard ?',
    a: "Enedis publie la consommation de la veille, le lendemain. C'est normal de ne pas voir la journée en cours.",
  },
  {
    q: 'Comment tout supprimer ?',
    a: 'Le bouton « Déconnecter » efface ta clé et toutes tes données de consommation de Cocon.',
  },
];

/** Questions fréquentes, en accordéons natifs (accessibles au clavier sans JS). */
export function LinkyHelp() {
  return (
    <section aria-labelledby="aide-energie" className="mt-6">
      <h2 id="aide-energie" className="mb-3 flex items-center gap-2 text-xl">
        <HelpCircle className="size-5 text-primary" aria-hidden="true" /> Besoin d'aide ?
      </h2>
      <div className="flex flex-col gap-2">
        {FAQ.map(({ q, a }) => (
          <details key={q} className="group rounded-3xl border border-line bg-surface px-4 py-3 open:bg-primary-soft">
            <summary className="cursor-pointer list-none font-bold marker:hidden">
              <span className="flex items-center justify-between gap-3">
                {q}
                <span className="text-primary-ink transition group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </span>
            </summary>
            <p className="mt-2 text-sm text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
