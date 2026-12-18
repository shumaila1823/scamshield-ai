import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Link2,
  Loader2,
  Mail,
  Megaphone,
  MessageSquareWarning,
  ShieldCheck,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { SAMPLE_CASES } from '../data/samples.ts';
import type { AnalysisReport, AnalysisType, UserProfile } from '../types.ts';
import { readJsonSafe } from '../utils/format.ts';
import { ReportView } from './ReportView.tsx';

interface AnalyzerViewProps {
  profile: UserProfile | null;
  initialMode: AnalysisType;
  onModeChange: (mode: AnalysisType) => void;
  onSignIn: () => void;
  onReportDeleted?: (id: number) => void;
}

const MODES: Array<{
  type: AnalysisType;
  label: string;
  placeholder: string;
  hint: string;
  icon: typeof MessageSquareWarning;
}> = [
  {
    type: 'message',
    label: 'Message',
    placeholder: 'Paste a suspicious SMS, WhatsApp, or direct message here...',
    hint: 'Checks urgency pressure, impersonation patterns, OTP/password requests, and payment coercion.',
    icon: MessageSquareWarning,
  },
  {
    type: 'url',
    label: 'URL',
    placeholder: 'Paste a suspicious URL (e.g., http://example-login.xyz/verify)...',
    hint: 'Static structural inspection only. ScamShield AI never opens, visits, or downloads content from submitted links.',
    icon: Link2,
  },
  {
    type: 'email',
    label: 'Email',
    placeholder: 'Paste email headers (From, Subject) and body text here...',
    hint: 'Inspects sender claims, free-webmail impersonation, credential lures, and risky attachment mentions.',
    icon: Mail,
  },
  {
    type: 'general',
    label: 'General Scam',
    placeholder: 'Paste an online ad, job offer, lottery notice, or investment pitch...',
    hint: 'Evaluates unrealistic reward claims, fake shopping offers, advance-fee requests, and social engineering.',
    icon: Megaphone,
  },
];

const PROGRESS_STAGES = [
  'Running deterministic rule checks...',
  'Isolating untrusted content for AI evaluation...',
  'Compiling explainable evidence and safety recommendations...',
];

export function AnalyzerView({
  profile,
  initialMode,
  onModeChange,
  onSignIn,
  onReportDeleted,
}: AnalyzerViewProps) {
  const [mode, setMode] = useState<AnalysisType>(initialMode);
  const [content, setContent] = useState('');
  const [redactSensitive, setRedactSensitive] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!analyzing) setMode(initialMode);
  }, [initialMode, analyzing]);

  useEffect(() => {
    if (!analyzing) {
      setStageIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < PROGRESS_STAGES.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => window.clearInterval(timer);
  }, [analyzing]);

  const activeConfig = MODES.find((m) => m.type === mode) ?? MODES[0];
  const samplesForMode = SAMPLE_CASES.filter((s) => s.mode === mode);

  const switchMode = (nextMode: AnalysisType) => {
    if (analyzing) return;
    setMode(nextMode);
    onModeChange(nextMode);
    setError(null);
    setReport(null);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setError('Please sign in to run live AI threat analysis and save reports.');
      return;
    }
    if (content.trim().length < 4) {
      setError('Please enter at least 4 characters to analyze.');
      return;
    }

    setAnalyzing(true);
    setError(null);
    setReport(null);

    try {
      const res = await authFetch(`/api/analyze/${mode}`, {
        method: 'POST',
        body: JSON.stringify({
          content: content.trim(),
          redactSensitive,
        }),
      });
      const data = await readJsonSafe<{ report: AnalysisReport }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Unable to complete analysis right now.');
      }
      if (!mountedRef.current) return;
      setReport(data.report);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to complete security analysis. Please try again.',
      );
    } finally {
      if (mountedRef.current) setAnalyzing(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/analyses/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await readJsonSafe(res);
      throw new Error(data.error || 'Could not delete report.');
    }
    if (mountedRef.current) setReport(null);
    onReportDeleted?.(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-50">
            AI Threat Analyzer
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Submit suspicious content for rule-based heuristics and explainable risk
            scoring.
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div
          className="inline-flex rounded-lg border border-slate-800 bg-[#0D1526] p-1"
          role="tablist"
          aria-label="Analysis mode"
        >
          {MODES.map((item) => {
            const Icon = item.icon;
            const active = mode === item.type;
            return (
              <button
                key={item.type}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={analyzing}
                onClick={() => switchMode(item.type)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  active
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Submission Card */}
      <form
        onSubmit={handleAnalyze}
        className="rounded-xl border border-slate-800 bg-[#0D1526] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-400">{activeConfig.hint}</p>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {content.length.toLocaleString()} / 15,000
          </span>
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={15000}
          rows={mode === 'url' ? 3 : 7}
          placeholder={activeConfig.placeholder}
          aria-label={`${activeConfig.label} content to analyze`}
          className="mt-3 w-full resize-y rounded-lg border border-slate-700 bg-[#070D19] p-4 font-mono text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />

        {/* Sample test cases */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400">Try a safe sample:</span>
          {samplesForMode.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setContent(sample.content);
                setError(null);
              }}
              className="rounded-md border border-slate-700 bg-[#070D19] px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-5">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={redactSensitive}
              onChange={(e) => setRedactSensitive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-[#070D19] accent-cyan-500"
            />
            <span>Redact OTP codes, card numbers, and ID sequences before saving</span>
          </label>

          <div className="flex items-center gap-2.5">
            {content && (
              <button
                type="button"
                onClick={() => {
                  setContent('');
                  setError(null);
                }}
                disabled={analyzing}
                className="rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:text-white disabled:opacity-50"
              >
                Clear
              </button>
            )}

            {profile ? (
              <button
                type="submit"
                disabled={analyzing || content.trim().length < 4}
                className="inline-flex items-center gap-2 rounded-md bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Analyze Content
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 rounded-md bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                Sign In to Analyze
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Progress Stepper */}
      {analyzing && (
        <div className="rounded-xl border border-cyan-500/30 bg-[#0D1526] p-5">
          <div className="flex items-center gap-3 text-sm font-medium text-cyan-300">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{PROGRESS_STAGES[stageIndex]}</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-cyan-400 transition-all duration-500"
              style={{ width: `${((stageIndex + 1) / PROGRESS_STAGES.length) * 90}%` }}
            />
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-rose-500/35 bg-[#0D1526] p-4">
          <div className="flex items-start justify-between gap-2.5 text-sm text-rose-300">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Completed Security Report */}
      {report && <ReportView report={report} onDelete={handleDelete} />}
    </div>
  );
}
