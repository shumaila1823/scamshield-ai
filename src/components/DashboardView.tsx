import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Link2,
  Mail,
  Megaphone,
  MessageSquareWarning,
  RefreshCw,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type {
  AnalysisSummaryItem,
  AnalysisType,
  DashboardStats,
  UserProfile,
} from '../types.ts';
import {
  formatAnalysisType,
  formatShortDate,
  getRiskHexColor,
  getRiskTextColor,
  readJsonSafe,
} from '../utils/format.ts';

interface DashboardViewProps {
  profile: UserProfile;
  onQuickAnalyze: (mode: AnalysisType) => void;
  onViewReport: (id: number) => void;
  onOpenHistory: () => void;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0D1526',
  border: '1px solid rgba(148, 163, 184, 0.2)',
  borderRadius: '8px',
  color: '#F1F5F9',
  fontSize: '12px',
};

export function DashboardView({
  profile,
  onQuickAnalyze,
  onViewReport,
  onOpenHistory,
}: DashboardViewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<AnalysisSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, actRes] = await Promise.all([
        authFetch('/api/dashboard/stats'),
        authFetch('/api/dashboard/activity'),
      ]);
      const statsJson = await readJsonSafe<{ stats: DashboardStats }>(statsRes);
      const actJson = await readJsonSafe<{ activity: AnalysisSummaryItem[] }>(actRes);
      if (!statsRes.ok) throw new Error(statsJson.error || 'Failed to load metrics.');
      if (!actRes.ok) throw new Error(actJson.error || 'Failed to load activity.');
      setStats(statsJson.stats);
      setActivity(actJson.activity);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 animate-pulse rounded-xl bg-[#0D1526]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((k) => (
            <div key={k} className="h-28 animate-pulse rounded-xl bg-[#0D1526]" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-xl bg-[#0D1526]" />
          <div className="h-72 animate-pulse rounded-xl bg-[#0D1526]" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-[#0D1526] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-rose-400" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Could not load dashboard data
              </h2>
              <p className="mt-1 text-sm text-slate-400">{error || 'Please try again.'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const highAndCritical = stats.highCount + stats.criticalCount;

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Analysis Bar */}
      <section className="flex flex-col justify-between gap-5 rounded-xl border border-slate-800 bg-[#0D1526] p-6 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-50">
            Welcome back, {profile.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Review your saved threat assessments or start a new static inspection.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {[
            { mode: 'message' as AnalysisType, label: 'Check Message', icon: MessageSquareWarning },
            { mode: 'url' as AnalysisType, label: 'Check URL', icon: Link2 },
            { mode: 'email' as AnalysisType, label: 'Check Email', icon: Mail },
            { mode: 'general' as AnalysisType, label: 'General Scam', icon: Megaphone },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.mode}
                type="button"
                onClick={() => onQuickAnalyze(btn.mode)}
                className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#070D19] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Icon className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                {btn.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={loadDashboard}
            aria-label="Refresh dashboard"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#070D19] px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5">
          <p className="text-xs font-medium text-slate-400">Total Analyses</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-slate-50">
            {stats.totalAnalyses}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Avg. risk score {stats.averageRiskScore}/100
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5">
          <p className="text-xs font-medium text-slate-400">High & Critical Threats</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-rose-400">
            {highAndCritical}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {stats.criticalCount} critical · {stats.highCount} high
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5">
          <p className="text-xs font-medium text-slate-400">Medium-Risk Threats</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-amber-400">
            {stats.mediumCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Score range 30–59
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-5">
          <p className="text-xs font-medium text-slate-400">Low-Risk Findings</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-emerald-400">
            {stats.lowCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Score range 0–29
          </p>
        </div>
      </section>

      {stats.totalAnalyses === 0 ? (
        <section className="rounded-xl border border-slate-800 bg-[#0D1526] px-6 py-14 text-center">
          <h2 className="font-display text-xl font-semibold text-slate-100">
            Your workspace has no saved reports yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            Analyze a suspicious message, URL, email, or advertisement—or try one of our
            safe simulated samples—to populate your analytics and security history.
          </p>
          <button
            type="button"
            onClick={() => onQuickAnalyze('message')}
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Run First Analysis
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      ) : (
        <>
          {/* Charts 2x2 Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* 14-day Activity */}
            <section className="min-w-0 rounded-xl border border-slate-800 bg-[#0D1526] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Analysis Activity (14 Days)
                </h2>
                <span className="text-xs text-slate-400">Total vs. High/Critical</span>
              </div>
              <div className="mt-4 h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart data={stats.activityTrend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cyanFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total Analyses"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      fill="url(#cyanFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="highOrCritical"
                      name="High / Critical"
                      stroke="#fb7185"
                      strokeWidth={1.75}
                      fill="transparent"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Risk Distribution */}
            <section className="min-w-0 rounded-xl border border-slate-800 bg-[#0D1526] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Threat Risk Distribution
                </h2>
                <span className="text-xs text-slate-400">By classification</span>
              </div>
              <div className="mt-4 h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={stats.riskDistribution} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="level" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
                    <Bar dataKey="count" name="Reports" radius={[6, 6, 0, 0]}>
                      {stats.riskDistribution.map((entry) => (
                        <Cell key={entry.level} fill={getRiskHexColor(entry.level)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Category Distribution */}
            <section className="min-w-0 rounded-xl border border-slate-800 bg-[#0D1526] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Threat Category Distribution
                </h2>
                <span className="text-xs text-slate-400">Top categories</span>
              </div>
              <div className="mt-4 h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={stats.categoryDistribution}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={130}
                      tickFormatter={(val: string) =>
                        val.length > 18 ? `${val.slice(0, 17)}...` : val
                      }
                      tick={{ fill: '#CBD5E1', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
                    <Bar dataKey="count" name="Reports" fill="#06b6d4" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Score Bands */}
            <section className="min-w-0 rounded-xl border border-slate-800 bg-[#0D1526] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Risk Score Bands
                </h2>
                <span className="text-xs text-slate-400">0–100 score spread</span>
              </div>
              <div className="mt-4 h-60 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={stats.scoreBands} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="band" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(148,163,184,0.06)' }} />
                    <Bar dataKey="count" name="Reports" radius={[6, 6, 0, 0]}>
                      <Cell fill="#34d399" />
                      <Cell fill="#fbbf24" />
                      <Cell fill="#fb923c" />
                      <Cell fill="#fb7185" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Recent Activity Table */}
          <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1526]">
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Recent Analysis Activity
              </h2>
              <button
                type="button"
                onClick={onOpenHistory}
                className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap"
              >
                View full history
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                    <th className="px-6 py-3 font-medium">Submitted Content</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 text-right font-medium">Score</th>
                    <th className="px-4 py-3 font-medium">Classification</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-6 py-3 text-right font-medium">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {activity.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="max-w-[260px] truncate px-6 py-3 text-slate-200">
                        {item.redactedPreview}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
                        {formatAnalysisType(item.analysisType)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300 whitespace-nowrap">
                        {item.threatCategory}
                      </td>
                      <td className={`px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums ${getRiskTextColor(item.riskLevel)}`}>
                        {item.riskScore}
                      </td>
                      <td className={`px-4 py-3 text-xs font-medium whitespace-nowrap ${getRiskTextColor(item.riskLevel)}`}>
                        {item.riskLevel} Risk
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                        {formatShortDate(item.createdAt)}
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onViewReport(item.id)}
                          className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
                        >
                          View report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
