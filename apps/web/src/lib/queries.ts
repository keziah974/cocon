import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, errorMessage } from './api';

/** Clés de cache centralisées : une seule source pour l'invalidation (DRY). */
export const keys = {
  me: ['me'] as const,
  recurring: ['expenses', 'recurring'] as const,
  oneOff: (month: string) => ['expenses', 'oneoff', month] as const,
  summary: (month: string) => ['summary', month] as const,
  invoices: ['invoices'] as const,
  energyStatus: ['energy', 'status'] as const,
  energyConsumption: ['energy', 'consumption'] as const,
  energyReadings: ['energy', 'readings'] as const,
  adminUsers: (q: string, page: number) => ['admin', 'users', q, page] as const,
  adminStats: ['admin', 'stats'] as const,
  adminAudit: (page: number) => ['admin', 'audit', page] as const,
};

export function useApiQuery<T>(key: QueryKey, path: string, enabled = true) {
  return useQuery({ queryKey: key, queryFn: () => api.get<T>(path), enabled });
}

interface MutationOptions<TVars, TResult> {
  fn: (vars: TVars) => Promise<TResult>;
  /** Préfixes de clés à invalider après succès. */
  invalidate?: QueryKey[];
  success?: string;
  onSuccess?: (result: TResult) => void;
}

/** Mutation standard : invalidation du cache + toasts de succès/erreur. */
export function useApiMutation<TVars = void, TResult = void>(options: MutationOptions<TVars, TResult>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: options.fn,
    onSuccess: async (result) => {
      await Promise.all((options.invalidate ?? []).map((queryKey) => client.invalidateQueries({ queryKey })));
      if (options.success) toast.success(options.success);
      options.onSuccess?.(result);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** Toute modification de dépense impacte les listes ET les résumés mensuels. */
export const EXPENSE_KEYS: QueryKey[] = [['expenses'], ['summary']];
