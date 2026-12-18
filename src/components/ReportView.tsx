import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Download,
  Info,
  ShieldAlert,
  Star,
  Trash2,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type { AnalysisReport } from '../types.ts';
import {
  defangContent,
  formatAnalysisType,
  formatDateTime,
  getRiskBarBg,
  getRiskTextColor,
  readJsonSafe,
} from '../utils/format.ts';
import { downloadSecurityReportPdf } from '../utils/pdfReport.ts';

interface ReportViewProps {
  report: AnalysisReport;
  onBack?: () => void;
  onDelete?: (id: number) => Promise<void>;
}

export function ReportView({ report, onBack, onDelete }: ReportViewProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [comments, setComments] = useState('');
  const [feedbackState, setFeedbackState] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const handleDelete = async () => {
    if (!onDelete) return;
    setDeleting(true);
    try {
      await onDelete(report.id);
    } finally {
      setDeleting(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comments.trim().length < 3) {
      setFeedbackState('error');
      setFeedbackMessage('Please add a brief comment before submitting.');
      return;
    }
    setFeedbackState('submitting');
    setFeedbackMessage('');
    try {
      const res = await authFetch('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          analysisId: report.id,
          rating,
          comments: comments.trim(),
        }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit feedback.');
      }
      setFeedbackState('sent');
      setComments('');
      setFeedbackMessage('Thank you. Your feedback has been saved.');
    } catch (err) {
      setFeedbackState('error');
      setFeedbackMessage(err instanceof Error ? err.message : 'Unable to send feedback.');
    }
  };

  const safeExcerpt = defangContent(report.submittedContent, report.analysisType);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md px-1 py-0.5"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          )}
          <span className="font-mono tabular-nums text-slate-200">{report.reportCode}</span>
          <span aria-hidden="true">·</span>
          <span>{formatAnalysisType(report.analysisType)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatDateTime(report.createdAt)}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadSecurityReportPdf(report)}
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#0D1526] px-3.5 py-2 text-xs font-medium text-slate-100 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </button>

          {onDelete && !confirmDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 rounded-md border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-400 hover:border-rose-500/50 hover:text-rose-300 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </button>
          )}

          {onDelete && confirmDelete && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-md bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60 whitespace-nowrap"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="rounded-md border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Primary Risk Score Summary */}
      <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-4 md:border-r md:border-slate-800 md:pr-8">
            <p className="text-xs font-medium text-slate-400">Overall Risk Score</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className={`font-display text-5xl font-bold tabular-nums ${getRiskTextColor(report.riskLevel)}`}>
                {report.riskScore}
              </span>
              <span className="font-mono text-sm text-slate-500">/ 100</span>
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${getRiskBarBg(report.riskLevel)}`}
                style={{ width: `${Math.max(4, Math.min(100, report.riskScore))}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[11px] tabular-nums text-slate-500">
              <span>0 Low</span>
              <span>30 Med</span>
              <span>60 High</span>
              <span>80 Crit</span>
            </div>
          </div>

          <div className="md:col-span-8">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className={`font-semibold ${getRiskTextColor(report.riskLevel)}`}>
                {report.riskLevel} Risk
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-200">{report.threatCategory}</span>
              <span aria-hidden="true">·</span>
              <span>Confidence: {report.confidence}</span>
            </div>
            <h2 className="mt-2 font-display text-xl font-semibold text-slate-50">
              Security Assessment Summary
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {report.summary}
            </p>
          </div>
        </div>
      </section>

      {/* Submitted Content (Defanged) */}
      <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Submitted Content (Defanged & Non-Executable)
          </h3>
          <span className="text-xs text-slate-400">
            Links are neutralized as plain text
          </span>
        </div>
        <pre className="mt-3 max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#070D19] p-4 font-mono text-xs leading-relaxed text-slate-300">
          {safeExcerpt}
        </pre>
      </section>

      {/* AI Indicators + Rule-Based Signals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Detected Suspicious Indicators
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {report.indicators.length} found
            </span>
          </div>

          {report.indicators.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              No strong suspicious indicators were identified in the submitted excerpt.
              Continue to verify senders independently.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-800">
              {report.indicators.map((ind, idx) => {
                const open = expandedIndex === idx;
                return (
                  <div key={`${ind.name}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => setExpandedIndex(open ? null : idx)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-3 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-100">
                          {ind.name}
                        </p>
                        <p className={`mt-0.5 text-xs ${getRiskTextColor(ind.severity)}`}>
                          {ind.severity} severity
                        </p>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                          open ? 'rotate-180 text-cyan-400' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {open && (
                      <div className="space-y-2 pb-4 text-sm">
                        <p className="rounded-md bg-[#070D19] px-3 py-2 font-mono text-xs text-slate-300 break-words">
                          Evidence: “{defangContent(ind.evidence, report.analysisType)}”
                        </p>
                        <p className="text-xs leading-relaxed text-slate-400">
                          {ind.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-6 lg:col-span-5">
          {/* Recommendations */}
          <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Recommended Safety Actions
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              {report.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Rule-based Heuristics */}
          <div className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-100">
                Static Rule-Based Checks
              </h3>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {report.ruleSignals.length} triggered
              </span>
            </div>
            {report.ruleSignals.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                None of the deterministic pattern checks fired on this input.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-800/80 text-xs">
                {report.ruleSignals.map((sig) => (
                  <li key={sig.ruleId} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">{sig.label}</span>
                      <span className={getRiskTextColor(sig.severity)}>{sig.severity}</span>
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-400">{sig.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Uncertainty & Limitations Notice */}
      <section className="rounded-xl border border-amber-500/25 bg-[#0D1526] p-5">
        <div className="flex items-start gap-3">
          {report.riskLevel === 'Low' ? (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          )}
          <div>
            <h3 className="text-xs font-semibold text-amber-300">
              Assessment Limitations & Uncertainty Notice
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {report.limitations}
            </p>
          </div>
        </div>
      </section>

      {/* Inline Feedback Widget */}
      <section className="rounded-xl border border-slate-800 bg-[#0D1526] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Rate this assessment
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Flag potential false positives or share whether this explanation helped you.
            </p>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`${value} out of 5 stars`}
                className="rounded p-1 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Star
                  className={`h-4 w-4 ${
                    value <= rating
                      ? 'fill-cyan-400 text-cyan-400'
                      : 'text-slate-600'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleFeedbackSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            maxLength={1000}
            placeholder="Optional note about accuracy, false positives, or missing clues..."
            className="flex-1 rounded-md border border-slate-700 bg-[#070D19] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={feedbackState === 'submitting'}
            className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-700 disabled:opacity-60 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {feedbackState === 'submitting' ? 'Saving...' : 'Submit Feedback'}
          </button>
        </form>
        {feedbackMessage && (
          <p
            className={`mt-2 flex items-center gap-1.5 text-xs ${
              feedbackState === 'error' ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {feedbackState === 'error' && (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {feedbackMessage}
          </p>
        )}
      </section>
    </div>
  );
}
