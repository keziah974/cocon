import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { toast } from 'sonner';

/** Propose de recharger quand une nouvelle version de l'application est disponible. */
export function ReloadPrompt() {
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (offlineReady) toast.success('Cocon est prêt à fonctionner hors ligne');
  }, [offlineReady]);

  useEffect(() => {
    if (!needRefresh) return;
    toast('Une nouvelle version de Cocon est disponible', {
      duration: Infinity,
      action: { label: 'Mettre à jour', onClick: () => void updateServiceWorker(true) },
    });
  }, [needRefresh, updateServiceWorker]);

  return null;
}
