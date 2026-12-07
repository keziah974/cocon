import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserDto } from '@cocon/shared';
import { api, ApiError } from '@/lib/api';
import { keys } from '@/lib/queries';

interface AuthContextValue {
  user: UserDto | null;
  isLoading: boolean;
  setUser: (user: UserDto | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchMe(): Promise<UserDto | null> {
  try {
    return await api.get<UserDto>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** Source de vérité de la session côté client (le cookie HttpOnly reste invisible au JS). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: keys.me, queryFn: fetchMe, staleTime: 5 * 60_000 });

  const setUser = (user: UserDto | null) => client.setQueryData(keys.me, user);
  const logout = async () => {
    await api.post('/auth/logout').catch(() => undefined);
    // On vide d'abord la session (sans détruire la requête observée, sinon les gardes
    // de navigation verraient encore l'ancien utilisateur), puis tout le reste du cache.
    setUser(null);
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== keys.me[0] });
  };

  return (
    <AuthContext.Provider value={{ user: data ?? null, isLoading, setUser, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
