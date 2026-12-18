import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, RefreshCw, Shield } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { AdminOverview, UserProfile, UserRole } from '../types.ts';
import { formatShortDate, getRiskHexColor, readJsonSafe } from '../utils/format.ts';

interface AdminViewProps {
  currentProfile: UserProfile;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#0D1526',
  border: '1px solid rgba(148, 163, 184, 0.2)',
  borderRadius: '8px',
  color: '#F1F5F9',
  fontSize: '12px',
};

export function AdminView({ currentProfile }: AdminViewProps) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/admin/overview');
      const json = await readJsonSafe<{ overview: AdminOverview }>(res);
      if (!res.ok) {
        throw new Error(json.error || 'Could not load admin overview.');
      }
      setData(json.overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleToggleRole = async (userId: number, currentRole: UserRole) => {
    const nextRole: UserRole = currentRole === 'admin' ? 'user' : 'admin';
    setUpdatingUserId(userId);
    setError(null);
    try {
      const res = await authFetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      const json = await readJsonSafe(res);
      if (!res.ok) throw new Error(json.error || 'Could not update role.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Role update failed.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="h-24 animate-pulse rounded-xl bg-[#0D1526]" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl bg-[#0D1526]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-rose-500/35 bg-[#0D1526] p-6">
        <div className="flex items-start gap-2.5 text-sm text-rose-300">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{error || 'Administrator overview is unavailable.'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-50">
            Administration Console
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Aggregate platform analytics, account roles, and user feedback. Individual
            submitted messages and private reports are strictly hidden to preserve user
            privacy.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#0D1526] px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Aggregate KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5">
          <p className="text-xs font-medium text-slate-400">Registered Users</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-50">
            {data.totalUsers}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5">
          <p className="text-xs font-medium text-slate-400">Platform Analyses</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-cyan-400">
            {data.totalAnalyses}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5">
          <p className="text-xs font-medium text-slate-400">Average Risk Score</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-50">
            {data.averageScore}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5">
          <p className="text-xs font-medium text-slate-400">Feedback Entries</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-50">
            {data.totalFeedback}
          </p>
        </div>
      </section>

      {/* Aggregate Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-slate-800 bg-[#0D1526] p-6">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Daily Platform Usage (14 Days)
          </h2>
          <div className="mt-4 h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={data.dailyUsage} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Analyses" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-slate-800 bg-[#0D1526] p-6">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Aggregate Risk Breakdown
          </h2>
          <div className="mt-4 h-56 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={data.riskBreakdown} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                <XAxis dataKey="level" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Reports" radius={[4, 4, 0, 0]}>
                  {data.riskBreakdown.map((entry) => (
                    <Cell key={entry.level} fill={getRiskHexColor(entry.level)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Category Trends */}
      {data.categoryTrends.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Threat Category Trends
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {data.categoryTrends.map((trend) => (
              <div key={trend.category} className="border-t border-slate-800 pt-3">
                <p className="truncate text-xs text-slate-400">{trend.category}</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-100">
                  {trend.count}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Users Table */}
      <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1526]">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            User Accounts
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <Shield className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Private submissions hidden
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="px-6 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 text-right font-medium">Analyses</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-6 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.users.map((u) => {
                const isSelf = u.id === currentProfile.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-3 text-slate-100">{u.fullName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">{u.email}</td>
                    <td className={`px-4 py-3 text-xs font-medium ${u.role === 'admin' ? 'text-cyan-400' : 'text-slate-400'}`}>
                      {u.role === 'admin' ? 'Admin' : 'User'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-200">
                      {u.analysisCount}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400">
                      {formatShortDate(u.createdAt)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      {isSelf ? (
                        <span className="text-xs text-slate-500">Current account</span>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingUserId === u.id}
                          onClick={() => handleToggleRole(u.id, u.role)}
                          className="text-xs font-medium text-cyan-400 hover:text-cyan-300 disabled:opacity-50"
                        >
                          {u.role === 'admin' ? 'Demote to User' : 'Make Admin'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Feedback Review */}
      <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
        <h2 className="font-display text-base font-semibold text-slate-100">
          Recent User Feedback
        </h2>
        {data.recentFeedback.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No feedback submitted yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-800/80">
            {data.recentFeedback.map((fb) => (
              <div key={fb.id} className="py-3.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    <span className="font-medium text-slate-200">{fb.userEmail}</span>
                    {fb.reportCode && (
                      <>
                        {' · '}
                        <span className="font-mono tabular-nums">{fb.reportCode}</span>
                      </>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-cyan-400">
                    {fb.rating}/5 · {formatShortDate(fb.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-300">{fb.comments}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
