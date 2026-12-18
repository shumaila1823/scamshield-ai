import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { AnalysisSummaryItem } from '../types.ts';
import {
  exportAnalysesCsv,
  formatAnalysisType,
  formatShortDate,
  getRiskTextColor,
  readJsonSafe,
} from '../utils/format.ts';

interface HistoryViewProps {
  onViewReport: (id: number) => void;
  onStartAnalyze: () => void;
}

export function HistoryView({ onViewReport, onStartAnalyze }: HistoryViewProps) {
  const [items, setItems] = useState<AnalysisSummaryItem[]>([]);
  const [search, setSearch] = useState('');
  const [riskLevel, setRiskLevel] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const [exporting, setExporting] = useState(false);

  const buildFilterParams = useCallback(
    (targetPage: number, targetPageSize: number) => {
      const params = new URLSearchParams({
        page: String(targetPage),
        pageSize: String(targetPageSize),
      });
      if (search.trim()) params.set('search', search.trim());
      if (riskLevel !== 'All') params.set('riskLevel', riskLevel);
      if (typeFilter !== 'All') params.set('type', typeFilter);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      return params;
    },
    [search, riskLevel, typeFilter, dateFrom, dateTo],
  );

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = buildFilterParams(page, 10);
      const res = await authFetch(`/api/analyses?${params.toString()}`);
      const data = await readJsonSafe<{
        items: AnalysisSummaryItem[];
        total: number;
        totalPages: number;
      }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Could not load threat history.');
      }
      if (page > data.totalPages) {
        setPage(data.totalPages);
        return;
      }
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load threat history.');
    } finally {
      setLoading(false);
    }
  }, [page, buildFilterParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadHistory();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadHistory]);

  const handleExportAll = async () => {
    setExporting(true);
    setError(null);
    try {
      const params = buildFilterParams(1, 200);
      const res = await authFetch(`/api/analyses?${params.toString()}`);
      const data = await readJsonSafe<{ items: AnalysisSummaryItem[] }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Unable to export reports.');
      }
      exportAnalysesCsv(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await authFetch(`/api/analyses/${id}`, { method: 'DELETE' });
      const data = await readJsonSafe(res);
      if (!res.ok) throw new Error(data.error || 'Unable to delete report.');
      setPendingDeleteId(null);
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete report.');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setRiskLevel('All');
    setTypeFilter('All');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-50">
            Threat History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Search, filter, export, or delete your private saved security assessments.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadHistory}
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#0D1526] px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>

          <button
            type="button"
            disabled={total === 0 || exporting}
            onClick={handleExportAll}
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#0D1526] px-4 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search report ID, category, or excerpt..."
              className="w-full rounded-md border border-slate-700 bg-[#070D19] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <select
            value={riskLevel}
            onChange={(e) => {
              setRiskLevel(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by risk level"
            className="rounded-md border border-slate-700 bg-[#070D19] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none md:col-span-2"
          >
            <option value="All">All risk levels</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by analysis type"
            className="rounded-md border border-slate-700 bg-[#070D19] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none md:col-span-2"
          >
            <option value="All">All types</option>
            <option value="message">Message</option>
            <option value="url">URL</option>
            <option value="email">Email</option>
            <option value="general">General Scam</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="rounded-md border border-slate-700 bg-[#070D19] px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none md:col-span-2"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="rounded-md border border-slate-700 bg-[#070D19] px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none md:col-span-2"
          />
        </div>

        {(search || riskLevel !== 'All' || typeFilter !== 'All' || dateFrom || dateTo) && (
          <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
            <span className="tabular-nums">{total} matching report(s)</span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-cyan-400 hover:text-cyan-300"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {error && (
        <div className="rounded-xl border border-rose-500/35 bg-[#0D1526] p-4 text-sm text-rose-300 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-rose-400" aria-hidden="true" />
          {error}
        </div>
      )}

      {/* Results Table */}
      <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1526]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="h-10 animate-pulse rounded bg-slate-800/50" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              No matching analyses found
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Adjust your search filters or run a new security analysis.
            </p>
            <button
              type="button"
              onClick={onStartAnalyze}
              className="mt-5 rounded-md bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              Analyze Content
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="px-6 py-3 font-medium">Report ID</th>
                  <th className="px-4 py-3 font-medium">Content Preview</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 text-right font-medium">Score</th>
                  <th className="px-4 py-3 font-medium">Level</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-6 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap">
                      {item.reportCode}
                    </td>
                    <td className="max-w-[230px] truncate px-4 py-3 text-slate-200">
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
                      {item.riskLevel}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400 whitespace-nowrap">
                      {formatShortDate(item.createdAt)}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      {pendingDeleteId === item.id ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="font-semibold text-rose-400 hover:text-rose-300"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="text-slate-400 hover:text-slate-200"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onViewReport(item.id)}
                            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(item.id)}
                            aria-label={`Delete report ${item.reportCode}`}
                            className="text-slate-500 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className="flex items-center justify-between border-t border-slate-800 px-6 py-3 text-xs text-slate-400">
            <span className="tabular-nums">
              Page {page} of {totalPages} · {total} total
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-slate-200 hover:border-slate-500 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-slate-200 hover:border-slate-500 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
