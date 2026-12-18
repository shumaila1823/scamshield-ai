import type { AnalysisSummaryItem, AnalysisType, RiskLevel } from '../types.ts';

export function defangContent(text: string, type: AnalysisType): string {
  if (type === 'url') {
    return text
      .trim()
      .replace(/^https:\/\//i, 'hxxps://')
      .replace(/^http:\/\//i, 'hxxp://')
      .replace(/\./g, '[.]');
  }
  return text.replace(/https?:\/\/[^\s]+/gi, (match) =>
    match
      .replace(/^https:\/\//i, 'hxxps://')
      .replace(/^http:\/\//i, 'hxxp://')
      .replace(/\./g, '[.]'),
  );
}

export function getRiskTextColor(level: RiskLevel): string {
  switch (level) {
    case 'Critical':
      return 'text-rose-400';
    case 'High':
      return 'text-orange-400';
    case 'Medium':
      return 'text-amber-400';
    case 'Low':
    default:
      return 'text-emerald-400';
  }
}

export function getRiskHexColor(level: RiskLevel): string {
  switch (level) {
    case 'Critical':
      return '#fb7185';
    case 'High':
      return '#fb923c';
    case 'Medium':
      return '#fbbf24';
    case 'Low':
    default:
      return '#34d399';
  }
}

export function getRiskBarBg(level: RiskLevel): string {
  switch (level) {
    case 'Critical':
      return 'bg-rose-500';
    case 'High':
      return 'bg-orange-500';
    case 'Medium':
      return 'bg-amber-400';
    case 'Low':
    default:
      return 'bg-emerald-400';
  }
}

export function formatAnalysisType(type: AnalysisType): string {
  switch (type) {
    case 'message':
      return 'Message';
    case 'url':
      return 'URL';
    case 'email':
      return 'Email';
    case 'general':
      return 'General Scam';
    default:
      return type;
  }
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAnalysesCsv(items: AnalysisSummaryItem[]): void {
  const headers = [
    'Report ID',
    'Date',
    'Type',
    'Category',
    'Risk Score',
    'Risk Level',
    'Confidence',
    'Preview',
    'Summary',
  ];
  const rows = items.map((item) => [
    item.reportCode,
    formatDateTime(item.createdAt),
    formatAnalysisType(item.analysisType),
    item.threatCategory,
    item.riskScore,
    item.riskLevel,
    item.confidence,
    defangContent(item.redactedPreview, item.analysisType),
    item.summary,
  ]);
  const csv = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `scamshield-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function readJsonSafe<T = Record<string, unknown>>(
  res: Response,
): Promise<T & { error?: string }> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await res.text().catch(() => '');
    const fallback = text && text.length < 200 && !text.trim().startsWith('<')
      ? text.trim()
      : `Request failed with status ${res.status}.`;
    return { error: fallback } as T & { error?: string };
  }
  try {
    return (await res.json()) as T & { error?: string };
  } catch {
    return { error: `Received an unreadable response (status ${res.status}).` } as T & {
      error?: string;
    };
  }
}

export function sanitizePdfText(input: string): string {
  return String(input ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, '');
}

