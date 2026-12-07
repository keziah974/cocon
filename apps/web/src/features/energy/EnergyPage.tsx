import { useState } from 'react';
import { KeyRound, RefreshCw, Unplug } from 'lucide-react';
import { formatCents, type EnergyConsumptionDto, type EnergyStatusDto } from '@cocon/shared';
import { MonthlyBarChart } from '@/components/charts/MonthlyBarChart';
import { Button, Card, PageHeader, Sheet, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDateTime, formatKwh, formatMonth } from '@/lib/format';
import { keys, useApiMutation, useApiQuery } from '@/lib/queries';
import { EnergySetup } from './EnergySetup';
import { LinkyHelp } from './LinkyHelp';
import { LinkyWizard } from './LinkyWizard';
import { ManualReadings } from './ManualReadings';
import { ENERGY_KEYS } from './keys';

export function EnergyPage() {
  const [updatingKey, setUpdatingKey] = useState(false);
  const { data: status, isLoading } = useApiQuery<EnergyStatusDto>(keys.energyStatus, '/energy/status');
  const connected = !!status?.provider;
  const { data: consumption } = useApiQuery<EnergyConsumptionDto>(
    keys.energyConsumption,
    '/energy/consumption?months=6',
    connected,
  );

  const sync = useApiMutation({
    fn: () => api.post<{ imported: number }>('/energy/sync'),
    invalidate: ENERGY_KEYS,
    success: 'Données à jour',
  });
  const disconnect = useApiMutation({
    fn: () => api.delete('/energy/settings'),
    invalidate: ENERGY_KEYS,
    success: 'Compteur déconnecté, données supprimées',
  });

  if (isLoading) return <Spinner />;

  const months = consumption?.monthTotals ?? [];
  const current = months.at(-1);

  return (
    <>
      <PageHeader title="Énergie" subtitle="Ta consommation d'électricité, mois par mois." />
      {!connected ? (
        <EnergySetup />
      ) : (
        <div className="flex flex-col gap-4">
          <Card className="border-0 bg-lime text-lime-fg">
            <p className="text-sm font-extrabold">
              {status.provider === 'conso-api' ? `Linky · PRM ••••${status.prm?.slice(-4)}` : 'Relevés manuels'}
            </p>
            {current ? (
              <>
                <p className="tabular mt-1 font-display text-4xl font-semibold">{formatKwh(current.kwh)}</p>
                <p className="mt-1 text-sm font-semibold">
                  {formatMonth(current.month)} · environ <strong>{formatCents(current.estimatedCents)}</strong>
                </p>
              </>
            ) : (
              <p className="mt-2 font-semibold">Pas encore de données, lance une synchronisation.</p>
            )}
            {status.lastSyncAt && <p className="mt-2 text-xs font-semibold">Dernière synchro : {formatDateTime(status.lastSyncAt)}</p>}
          </Card>

          {months.length > 0 && (
            <Card>
              <h2 className="text-xl font-semibold">Consommation mensuelle</h2>
              <MonthlyBarChart
                label="Consommation électrique mensuelle"
                data={months.map((m) => ({ month: m.month, value: m.kwh }))}
                highlight={current?.month}
                formatValue={formatKwh}
              />
            </Card>
          )}

          {status.provider === 'manual' && <ManualReadings />}

          <div className="flex flex-wrap gap-2">
            {status.provider === 'conso-api' && (
              <Button onClick={() => sync.mutate()} loading={sync.isPending}>
                <RefreshCw className="size-4" aria-hidden="true" /> Synchroniser
              </Button>
            )}
            {status.provider === 'conso-api' && (
              <Button variant="secondary" onClick={() => setUpdatingKey(true)}>
                <KeyRound className="size-4" aria-hidden="true" /> Mettre à jour ma clé
              </Button>
            )}
            <Button
              variant="danger"
              loading={disconnect.isPending}
              onClick={() => confirm('Déconnecter et supprimer les données énergie ?') && disconnect.mutate()}
            >
              <Unplug className="size-4" aria-hidden="true" /> Déconnecter
            </Button>
          </div>
        </div>
      )}
      <LinkyHelp />
      <Sheet
        open={updatingKey}
        onOpenChange={setUpdatingKey}
        title="Mettre à jour ma clé"
        description="Ton historique est conservé, seule la clé change."
      >
        {status && <LinkyWizard current={status} onDone={() => setUpdatingKey(false)} />}
      </Sheet>
    </>
  );
}
