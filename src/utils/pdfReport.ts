import { jsPDF } from 'jspdf';
import type { AnalysisReport } from '../types.ts';
import {
  defangContent,
  formatAnalysisType,
  formatDateTime,
  sanitizePdfText,
} from './format.ts';

export function downloadSecurityReportPdf(report: AnalysisReport): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 52) {
      doc.addPage();
      y = 48;
    }
  };

  // Header band
  doc.setFillColor(7, 13, 25);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(34, 211, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('SCAMSHIELD AI', margin, 34);
  doc.setTextColor(241, 245, 249);
  doc.setFontSize(18);
  doc.text('Threat Assessment Report', margin, 58);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    sanitizePdfText(
      `Report ID: ${report.reportCode}   |   ${formatDateTime(report.createdAt)}`,
    ),
    margin,
    74,
  );

  y = 114;

  // Risk summary row
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, maxWidth, 60, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(`${report.riskScore} / 100`, margin + 16, y + 36);
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('RISK SCORE', margin + 16, y + 50);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text(`Level: ${report.riskLevel} Risk`, margin + 160, y + 26);
  doc.text(sanitizePdfText(`Category: ${report.threatCategory}`), margin + 160, y + 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(
      `Type: ${formatAnalysisType(report.analysisType)}   |   Confidence: ${report.confidence}`,
    ),
    margin + 160,
    y + 54,
  );

  y += 84;

  // Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Executive Summary', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(sanitizePdfText(report.summary), maxWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 16;

  // Submitted Content (defanged)
  ensureSpace(80);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Submitted Content (Defanged Excerpt)', margin, y);
  y += 14;
  const defanged = sanitizePdfText(
    defangContent(report.submittedContent.slice(0, 1200), report.analysisType),
  );
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  const contentLines = doc.splitTextToSize(defanged, maxWidth - 16);
  const boxHeight = Math.min(contentLines.length * 11.5 + 18, 160);
  const visibleLines = contentLines.slice(0, Math.floor((boxHeight - 14) / 11.5));
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, maxWidth, boxHeight, 'FD');
  doc.text(visibleLines, margin + 8, y + 14);
  y += boxHeight + 20;

  // Indicators
  ensureSpace(60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`Detected Indicators (${report.indicators.length})`, margin, y);
  y += 16;

  if (report.indicators.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text('No significant suspicious indicators were identified.', margin, y);
    y += 20;
  } else {
    for (const ind of report.indicators) {
      const expLines = doc.splitTextToSize(
        sanitizePdfText(ind.explanation),
        maxWidth - 12,
      );
      const evLines = doc.splitTextToSize(
        sanitizePdfText(`Evidence: "${defangContent(ind.evidence, report.analysisType)}"`),
        maxWidth - 12,
      );
      const blockH = 22 + expLines.length * 12.5 + evLines.length * 11.5;
      ensureSpace(blockH + 10);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(sanitizePdfText(`${ind.name}  [${ind.severity}]`), margin, y);
      y += 13;

      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(evLines, margin + 8, y);
      y += evLines.length * 11.5 + 2;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text(expLines, margin + 8, y);
      y += expLines.length * 12.5 + 10;
    }
  }

  // Recommendations
  ensureSpace(70);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Recommended Safety Actions', margin, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  for (let idx = 0; idx < report.recommendations.length; idx++) {
    const recLines = doc.splitTextToSize(
      sanitizePdfText(`${idx + 1}. ${report.recommendations[idx]}`),
      maxWidth - 6,
    );
    ensureSpace(recLines.length * 13 + 6);
    doc.text(recLines, margin, y);
    y += recLines.length * 13 + 5;
  }

  y += 12;

  // Limitations Disclaimer
  const limLines = doc.splitTextToSize(sanitizePdfText(report.limitations), maxWidth - 20);
  const limHeight = limLines.length * 12 + 30;
  ensureSpace(limHeight + 16);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, maxWidth, limHeight, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text('Assessment Limitations & Uncertainty Notice', margin + 10, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(limLines, margin + 10, y + 29);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Generated by ScamShield AI - Never guarantees content safety. Verify independently.',
    margin,
    pageHeight - 24,
  );

  doc.save(`${report.reportCode}.pdf`);
}
