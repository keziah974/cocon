import { useDeferredValue, useState } from 'react';
import { ArrowLeft, KeyRound, Search, ShieldCheck, ShieldOff, Trash2, UserCheck, UserX } from 'lucide-react';
import { Link } from 'react-router';
import type { AdminUserDto, AuditLogDto, Paginated } from '@cocon/shared';
import { useAuth } from '@/auth/AuthProvider';
import { Button, Card, Input, PageHeader, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/format';
import { keys, useApiMutation, useApiQuery } from '@/lib/queries';

interface Stats {
  users: number;
  active: number;
  admins: number;
  newThisMonth: number;
}

const ACTION_LABELS: Record<string, string> = {
  'auth.register': 'Inscription',
  'auth.login': 'Connexion',
  'auth.login_failed': 'Échec de connexion',
  'auth.locked': 'Compte verrouillé',
  'auth.logout': 'Déconnexion',
  'auth.password_changed': 'Mot de passe changé',
  'auth.reset_requested': 'Reset demandé',
  'auth.reset_completed': 'Reset effectué',
  'auth.account_deleted': 'Compte supprimé',
  'admin.user_updated': 'Admin : utilisateur modifié',
  'admin.user_deleted': 'Admin : utilisateur supprimé',
  'admin.reset_sent': 'Admin : lien de reset envoyé',
};

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-4">
      <p className="text-sm font-bold text-muted">{label}</p>
      <p className="tabular font-display text-3xl font-semibold">{value}</p>
    </Card>
  );
}

function UserCard({ user, isSelf }: { user: AdminUserDto; isSelf: boolean }) {
  const ADMIN_KEYS = [['admin']];
  const update = useApiMutation({
    fn: (body: { role?: 'user' | 'admin'; isActive?: boolean }) => api.patch(`/admin/users/${user.id}`, body),
    invalidate: ADMIN_KEYS,
    success: 'Utilisateur mis à jour',
  });
  const reset = useApiMutation({
    fn: () => api.post(`/admin/users/${user.id}/password-reset`),
    success: `Lien envoyé à ${user.email}`,
  });
  const remove = useApiMutation({
    fn: () => api.delete(`/admin/users/${user.id}`),
    invalidate: ADMIN_KEYS,
    success: 'Utilisateur supprimé',
  });

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-bold">
            {user.name}{' '}
            {user.role === 'admin' && (
              <span className="ml-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">Admin</span>
            )}
            {!user.isActive && (
              <span className="ml-1 rounded-full bg-danger-soft px-2 py-0.5 text-xs text-danger">Désactivé</span>
            )}
          </p>
          <p className="truncate text-sm text-muted">{user.email}</p>
          <p className="mt-1 text-xs text-muted">
            Inscrit le {formatDate(user.createdAt)} · {user.expenseCount} dépense(s) ·{' '}
            {user.lastLoginAt ? `vu le ${formatDate(user.lastLoginAt)}` : 'jamais connecté'}
          </p>
        </div>
      </div>
      {isSelf ? (
        <p className="mt-3 text-xs text-muted">C'est toi 👋</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            className="h-9 px-3 text-sm"
            loading={update.isPending}
            onClick={() => update.mutate({ role: user.role === 'admin' ? 'user' : 'admin' })}
          >
            {user.role === 'admin' ? <ShieldOff className="size-4" aria-hidden="true" /> : <ShieldCheck className="size-4" aria-hidden="true" />}
            {user.role === 'admin' ? 'Retirer admin' : 'Passer admin'}
          </Button>
          <Button
            variant="secondary"
            className="h-9 px-3 text-sm"
            onClick={() => update.mutate({ isActive: !user.isActive })}
          >
            {user.isActive ? <UserX className="size-4" aria-hidden="true" /> : <UserCheck className="size-4" aria-hidden="true" />}
            {user.isActive ? 'Désactiver' : 'Réactiver'}
          </Button>
          <Button variant="secondary" className="h-9 px-3 text-sm" loading={reset.isPending} onClick={() => reset.mutate()}>
            <KeyRound className="size-4" aria-hidden="true" /> Envoyer un reset
          </Button>
          <Button
            variant="danger"
            className="h-9 px-3 text-sm"
            onClick={() => confirm(`Supprimer définitivement ${user.email} ?`) && remove.mutate()}
          >
            <Trash2 className="size-4" aria-hidden="true" /> Supprimer
          </Button>
        </div>
      )}
    </Card>
  );
}

function UsersTab() {
  const { user: me } = useAuth();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const q = useDeferredValue(query.trim());
  const { data, isLoading } = useApiQuery<Paginated<AdminUserDto>>(
    keys.adminUsers(q, page),
    `/admin/users?${new URLSearchParams({ q, page: String(page) })}`,
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <label className="relative mb-4 block">
        <span className="sr-only">Rechercher un utilisateur</span>
        <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <Input
          type="search"
          placeholder="Nom ou e-mail…"
          className="pl-11"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />
      </label>
      {isLoading ? (
        <Spinner />
      ) : (
        <ul className="flex flex-col gap-3">
          {data?.items.map((u) => (
            <li key={u.id}>
              <UserCard user={u} isSelf={u.id === me?.id} />
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="Pagination" className="mt-4 flex items-center justify-between">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          Précédent
        </Button>
        <span className="text-sm font-bold text-muted">
          Page {page} / {pages}
        </span>
        <Button variant="secondary" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
          Suivant
        </Button>
      </nav>
    </>
  );
}

function AuditTab() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useApiQuery<Paginated<AuditLogDto>>(keys.adminAudit(page), `/admin/audit?page=${page}&pageSize=30`);
  if (isLoading) return <Spinner />;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <>
      <Card className="p-3">
        <ul className="divide-y divide-line/60">
          {data?.items.map((log) => (
            <li key={log.id} className="px-2 py-2.5 text-sm">
              <p className="font-bold">{ACTION_LABELS[log.action] ?? log.action}</p>
              <p className="text-muted">
                {formatDateTime(log.createdAt)} · {log.actorEmail ?? 'anonyme'} · {log.ip ?? '—'}
              </p>
            </li>
          ))}
        </ul>
      </Card>
      <nav aria-label="Pagination du journal" className="mt-4 flex items-center justify-between">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          Précédent
        </Button>
        <span className="text-sm font-bold text-muted">
          Page {page} / {pages}
        </span>
        <Button variant="secondary" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
          Suivant
        </Button>
      </nav>
    </>
  );
}

export function AdminPage() {
  const [tab, setTab] = useState<'users' | 'audit'>('users');
  const { data: stats } = useApiQuery<Stats>(keys.adminStats, '/admin/stats');
  const tabs = [
    { id: 'users' as const, label: 'Utilisateurs' },
    { id: 'audit' as const, label: 'Journal de sécurité' },
  ];

  return (
    <>
      <Link to="/profil" className="mb-3 inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> Profil
      </Link>
      <PageHeader title="Administration" subtitle="Gestion des comptes et suivi de sécurité." />
      {stats && (
        <div className="mb-5 grid grid-cols-2 gap-3">
          <StatTile label="Comptes" value={stats.users} />
          <StatTile label="Actifs" value={stats.active} />
          <StatTile label="Admins" value={stats.admins} />
          <StatTile label="Nouveaux ce mois" value={stats.newThisMonth} />
        </div>
      )}
      <div role="tablist" aria-label="Sections" className="mb-4 flex gap-2 rounded-full bg-surface-2 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-full py-2 text-sm font-bold transition ${
              tab === t.id ? 'bg-surface shadow-cozy' : 'text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'users' ? <UsersTab /> : <AuditTab />}
      </div>
    </>
  );
}
