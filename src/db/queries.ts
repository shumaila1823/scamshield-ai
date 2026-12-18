import {
  and,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db } from './index.ts';
import {
  analyses,
  feedback,
  profiles,
  recommendations,
  threatIndicators,
} from './schema.ts';
import type {
  AdminOverview,
  AnalysisReport,
  AnalysisSummaryItem,
  AnalysisType,
  ConfidenceLevel,
  DashboardStats,
  RiskLevel,
  RuleSignal,
  ThreatIndicator,
  UserProfile,
  UserRole,
} from '../types.ts';

function sanitizeDbError(context: string, error: unknown): Error {
  console.error(`Database error (${context}):`, error);
  return new Error('Database request could not be completed. Please try again later.', {
    cause: error,
  });
}

function getInitialAdminEmail(): string {
  return (process.env['ADMIN_EMAIL'] || 'rshumaila316@gmail.com').trim().toLowerCase();
}

export async function getOrCreateProfile(
  uid: string,
  email: string,
  displayName?: string,
): Promise<UserProfile> {
  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const defaultName =
      (displayName && displayName.trim()) ||
      (normalizedEmail.split('@')[0] || 'Security Analyst');
    const shouldBeAdmin = normalizedEmail === getInitialAdminEmail();

    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const row = existing[0];
      if (shouldBeAdmin && row.role !== 'admin') {
        const updated = await db
          .update(profiles)
          .set({ role: 'admin', email: normalizedEmail || row.email })
          .where(eq(profiles.id, row.id))
          .returning();
        const u = updated[0];
        return {
          id: u.id,
          uid: u.uid,
          fullName: u.fullName,
          email: u.email,
          role: u.role as UserRole,
          createdAt: u.createdAt.toISOString(),
        };
      }
      return {
        id: row.id,
        uid: row.uid,
        fullName: row.fullName,
        email: row.email,
        role: row.role as UserRole,
        createdAt: row.createdAt.toISOString(),
      };
    }

    const inserted = await db
      .insert(profiles)
      .values({
        uid,
        email: normalizedEmail || `${uid}@unknown.local`,
        fullName: defaultName,
        role: shouldBeAdmin ? 'admin' : 'user',
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email: normalizedEmail || `${uid}@unknown.local`,
          ...(shouldBeAdmin ? { role: 'admin' } : {}),
        },
      })
      .returning();

    const row = inserted[0];
    return {
      id: row.id,
      uid: row.uid,
      fullName: row.fullName,
      email: row.email,
      role: row.role as UserRole,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    throw sanitizeDbError('getOrCreateProfile', error);
  }
}

export async function updateProfileName(
  uid: string,
  fullName: string,
): Promise<UserProfile | null> {
  try {
    const updated = await db
      .update(profiles)
      .set({ fullName: fullName.trim() })
      .where(eq(profiles.uid, uid))
      .returning();
    if (!updated[0]) return null;
    const row = updated[0];
    return {
      id: row.id,
      uid: row.uid,
      fullName: row.fullName,
      email: row.email,
      role: row.role as UserRole,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    throw sanitizeDbError('updateProfileName', error);
  }
}

export async function saveAnalysisReport(params: {
  userId: number;
  reportCode: string;
  analysisType: AnalysisType;
  submittedContent: string;
  redactedPreview: string;
  riskScore: number;
  riskLevel: RiskLevel;
  threatCategory: string;
  confidence: ConfidenceLevel;
  summary: string;
  limitations: string;
  ruleSignals: RuleSignal[];
  indicators: ThreatIndicator[];
  recommendationsList: string[];
}): Promise<AnalysisReport> {
  try {
    const saved = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(analyses)
        .values({
          reportCode: params.reportCode,
          userId: params.userId,
          analysisType: params.analysisType,
          submittedContent: params.submittedContent,
          redactedPreview: params.redactedPreview,
          riskScore: params.riskScore,
          riskLevel: params.riskLevel,
          threatCategory: params.threatCategory,
          confidence: params.confidence,
          summary: params.summary,
          limitations: params.limitations,
          ruleSignals: JSON.stringify(params.ruleSignals),
        })
        .returning();

      let insertedIndicators: Array<{
        id: number;
        indicatorName: string;
        severity: string;
        evidence: string;
        explanation: string;
      }> = [];

      if (params.indicators.length > 0) {
        insertedIndicators = await tx
          .insert(threatIndicators)
          .values(
            params.indicators.map((ind) => ({
              analysisId: inserted.id,
              indicatorName: ind.name,
              severity: ind.severity,
              evidence: ind.evidence,
              explanation: ind.explanation,
            })),
          )
          .returning();
      }

      let insertedRecs: Array<{ recommendation: string }> = [];
      if (params.recommendationsList.length > 0) {
        insertedRecs = await tx
          .insert(recommendations)
          .values(
            params.recommendationsList.map((rec) => ({
              analysisId: inserted.id,
              recommendation: rec,
            })),
          )
          .returning();
      }

      return { inserted, insertedIndicators, insertedRecs };
    });

    return {
      id: saved.inserted.id,
      reportCode: saved.inserted.reportCode,
      analysisType: saved.inserted.analysisType as AnalysisType,
      submittedContent: saved.inserted.submittedContent,
      redactedPreview: saved.inserted.redactedPreview,
      riskScore: saved.inserted.riskScore,
      riskLevel: saved.inserted.riskLevel as RiskLevel,
      threatCategory: saved.inserted.threatCategory,
      confidence: saved.inserted.confidence as ConfidenceLevel,
      summary: saved.inserted.summary,
      limitations: saved.inserted.limitations,
      ruleSignals: params.ruleSignals,
      indicators: saved.insertedIndicators.map((i) => ({
        id: i.id,
        name: i.indicatorName,
        severity: i.severity as RiskLevel,
        evidence: i.evidence,
        explanation: i.explanation,
      })),
      recommendations: saved.insertedRecs.map((r) => r.recommendation),
      createdAt: saved.inserted.createdAt.toISOString(),
    };
  } catch (error) {
    throw sanitizeDbError('saveAnalysisReport', error);
  }
}

export async function listAnalysesForUser(params: {
  userId: number;
  search?: string;
  riskLevel?: string;
  analysisType?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  items: AnalysisSummaryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  try {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(200, Math.max(1, params.pageSize ?? 12));
    const conditions: SQL[] = [eq(analyses.userId, params.userId)];

    if (params.riskLevel && params.riskLevel !== 'All') {
      conditions.push(eq(analyses.riskLevel, params.riskLevel));
    }
    if (params.analysisType && params.analysisType !== 'All') {
      conditions.push(eq(analyses.analysisType, params.analysisType));
    }
    if (params.search && params.search.trim()) {
      const pattern = `%${params.search.trim()}%`;
      const searchCond = or(
        ilike(analyses.redactedPreview, pattern),
        ilike(analyses.threatCategory, pattern),
        ilike(analyses.reportCode, pattern),
        ilike(analyses.summary, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    }
    if (params.dateFrom) {
      const fromDate = new Date(`${params.dateFrom}T00:00:00.000Z`);
      if (!Number.isNaN(fromDate.getTime())) {
        conditions.push(gte(analyses.createdAt, fromDate));
      }
    }
    if (params.dateTo) {
      const toDate = new Date(`${params.dateTo}T23:59:59.999Z`);
      if (!Number.isNaN(toDate.getTime())) {
        conditions.push(lte(analyses.createdAt, toDate));
      }
    }

    const whereClause = and(...conditions);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(analyses)
      .where(whereClause);

    const rows = await db
      .select({
        id: analyses.id,
        reportCode: analyses.reportCode,
        analysisType: analyses.analysisType,
        redactedPreview: analyses.redactedPreview,
        riskScore: analyses.riskScore,
        riskLevel: analyses.riskLevel,
        threatCategory: analyses.threatCategory,
        confidence: analyses.confidence,
        summary: analyses.summary,
        createdAt: analyses.createdAt,
      })
      .from(analyses)
      .where(whereClause)
      .orderBy(desc(analyses.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    return {
      items: rows.map((r) => ({
        id: r.id,
        reportCode: r.reportCode,
        analysisType: r.analysisType as AnalysisType,
        redactedPreview: r.redactedPreview,
        riskScore: r.riskScore,
        riskLevel: r.riskLevel as RiskLevel,
        threatCategory: r.threatCategory,
        confidence: r.confidence as ConfidenceLevel,
        summary: r.summary,
        createdAt: r.createdAt.toISOString(),
      })),
      total: Number(total ?? 0),
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(Number(total ?? 0) / pageSize)),
    };
  } catch (error) {
    throw sanitizeDbError('listAnalysesForUser', error);
  }
}

export async function getAnalysisByIdForUser(
  analysisId: number,
  userId: number,
): Promise<AnalysisReport | null> {
  try {
    const [row] = await db
      .select()
      .from(analyses)
      .where(and(eq(analyses.id, analysisId), eq(analyses.userId, userId)))
      .limit(1);

    if (!row) return null;

    const [indicatorRows, recRows] = await Promise.all([
      db
        .select()
        .from(threatIndicators)
        .where(eq(threatIndicators.analysisId, row.id)),
      db
        .select()
        .from(recommendations)
        .where(eq(recommendations.analysisId, row.id)),
    ]);

    let parsedRules: RuleSignal[] = [];
    try {
      const candidate = JSON.parse(row.ruleSignals);
      if (Array.isArray(candidate)) parsedRules = candidate;
    } catch {
      parsedRules = [];
    }

    return {
      id: row.id,
      reportCode: row.reportCode,
      analysisType: row.analysisType as AnalysisType,
      submittedContent: row.submittedContent,
      redactedPreview: row.redactedPreview,
      riskScore: row.riskScore,
      riskLevel: row.riskLevel as RiskLevel,
      threatCategory: row.threatCategory,
      confidence: row.confidence as ConfidenceLevel,
      summary: row.summary,
      limitations: row.limitations,
      ruleSignals: parsedRules,
      indicators: indicatorRows.map((i) => ({
        id: i.id,
        name: i.indicatorName,
        severity: i.severity as RiskLevel,
        evidence: i.evidence,
        explanation: i.explanation,
      })),
      recommendations: recRows.map((r) => r.recommendation),
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    throw sanitizeDbError('getAnalysisByIdForUser', error);
  }
}

export async function deleteAnalysisForUser(
  analysisId: number,
  userId: number,
): Promise<boolean> {
  try {
    const deleted = await db
      .delete(analyses)
      .where(and(eq(analyses.id, analysisId), eq(analyses.userId, userId)))
      .returning({ id: analyses.id });
    return deleted.length > 0;
  } catch (error) {
    throw sanitizeDbError('deleteAnalysisForUser', error);
  }
}

export async function getDashboardStatsForUser(
  userId: number,
): Promise<DashboardStats> {
  try {
    const allRows = await db
      .select({
        riskScore: analyses.riskScore,
        riskLevel: analyses.riskLevel,
        threatCategory: analyses.threatCategory,
        createdAt: analyses.createdAt,
      })
      .from(analyses)
      .where(eq(analyses.userId, userId));

    const totalAnalyses = allRows.length;
    let criticalCount = 0;
    let highCount = 0;
    let mediumCount = 0;
    let lowCount = 0;
    let scoreSum = 0;
    const categoryMap = new Map<string, number>();
    const bandCounts = [0, 0, 0, 0];

    for (const row of allRows) {
      scoreSum += row.riskScore;
      if (row.riskLevel === 'Critical') criticalCount++;
      else if (row.riskLevel === 'High') highCount++;
      else if (row.riskLevel === 'Medium') mediumCount++;
      else lowCount++;

      categoryMap.set(
        row.threatCategory,
        (categoryMap.get(row.threatCategory) ?? 0) + 1,
      );

      if (row.riskScore <= 29) bandCounts[0]++;
      else if (row.riskScore <= 59) bandCounts[1]++;
      else if (row.riskScore <= 79) bandCounts[2]++;
      else bandCounts[3]++;
    }

    // Build 14-day activity timeline
    const today = new Date();
    const dayMap = new Map<string, { total: number; highOrCritical: number; label: string }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dayMap.set(iso, { total: 0, highOrCritical: 0, label });
    }

    for (const row of allRows) {
      const iso = row.createdAt.toISOString().slice(0, 10);
      const bucket = dayMap.get(iso);
      if (bucket) {
        bucket.total += 1;
        if (row.riskLevel === 'High' || row.riskLevel === 'Critical') {
          bucket.highOrCritical += 1;
        }
      }
    }

    const activityTrend = Array.from(dayMap.entries()).map(([date, val]) => ({
      date,
      label: val.label,
      total: val.total,
      highOrCritical: val.highOrCritical,
    }));

    const categoryDistribution = Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return {
      totalAnalyses,
      criticalCount,
      highCount,
      mediumCount,
      lowCount,
      averageRiskScore: totalAnalyses > 0 ? Math.round(scoreSum / totalAnalyses) : 0,
      riskDistribution: [
        { level: 'Low', count: lowCount },
        { level: 'Medium', count: mediumCount },
        { level: 'High', count: highCount },
        { level: 'Critical', count: criticalCount },
      ],
      categoryDistribution,
      activityTrend,
      scoreBands: [
        { band: '0–29', count: bandCounts[0] },
        { band: '30–59', count: bandCounts[1] },
        { band: '60–79', count: bandCounts[2] },
        { band: '80–100', count: bandCounts[3] },
      ],
    };
  } catch (error) {
    throw sanitizeDbError('getDashboardStatsForUser', error);
  }
}

export async function createFeedbackEntry(params: {
  userId: number;
  analysisId?: number | null;
  rating: number;
  comments: string;
}) {
  try {
    if (params.analysisId) {
      const [owned] = await db
        .select({ id: analyses.id })
        .from(analyses)
        .where(
          and(
            eq(analyses.id, params.analysisId),
            eq(analyses.userId, params.userId),
          ),
        )
        .limit(1);
      if (!owned) {
        return null;
      }
    }

    const [created] = await db
      .insert(feedback)
      .values({
        userId: params.userId,
        analysisId: params.analysisId ?? null,
        rating: params.rating,
        comments: params.comments.trim(),
      })
      .returning();

    return {
      id: created.id,
      rating: created.rating,
      comments: created.comments,
      createdAt: created.createdAt.toISOString(),
    };
  } catch (error) {
    throw sanitizeDbError('createFeedbackEntry', error);
  }
}

export async function getAdminOverviewData(): Promise<AdminOverview> {
  try {
    // Privacy-safe: aggregate metrics only. Never select submittedContent or indicators.
    const [userRows, analysisAggRows, feedbackRows] = await Promise.all([
      db
        .select({
          id: profiles.id,
          fullName: profiles.fullName,
          email: profiles.email,
          role: profiles.role,
          createdAt: profiles.createdAt,
          analysisCount: sql<number>`count(${analyses.id})::int`,
        })
        .from(profiles)
        .leftJoin(analyses, eq(analyses.userId, profiles.id))
        .groupBy(profiles.id)
        .orderBy(desc(profiles.createdAt)),
      db
        .select({
          riskScore: analyses.riskScore,
          riskLevel: analyses.riskLevel,
          threatCategory: analyses.threatCategory,
          createdAt: analyses.createdAt,
        })
        .from(analyses),
      db
        .select({
          id: feedback.id,
          rating: feedback.rating,
          comments: feedback.comments,
          createdAt: feedback.createdAt,
          userEmail: profiles.email,
          reportCode: analyses.reportCode,
        })
        .from(feedback)
        .innerJoin(profiles, eq(feedback.userId, profiles.id))
        .leftJoin(analyses, eq(feedback.analysisId, analyses.id))
        .orderBy(desc(feedback.createdAt))
        .limit(30),
    ]);

    const categoryMap = new Map<string, number>();
    const riskCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    let scoreSum = 0;

    const today = new Date();
    const dailyMap = new Map<string, { label: string; count: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      dailyMap.set(d.toISOString().slice(0, 10), {
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count: 0,
      });
    }

    for (const row of analysisAggRows) {
      scoreSum += row.riskScore;
      categoryMap.set(
        row.threatCategory,
        (categoryMap.get(row.threatCategory) ?? 0) + 1,
      );
      if (row.riskLevel === 'Critical') riskCounts.Critical++;
      else if (row.riskLevel === 'High') riskCounts.High++;
      else if (row.riskLevel === 'Medium') riskCounts.Medium++;
      else riskCounts.Low++;

      const dayBucket = dailyMap.get(row.createdAt.toISOString().slice(0, 10));
      if (dayBucket) dayBucket.count += 1;
    }

    return {
      totalUsers: userRows.length,
      totalAnalyses: analysisAggRows.length,
      totalFeedback: feedbackRows.length,
      averageScore:
        analysisAggRows.length > 0
          ? Math.round(scoreSum / analysisAggRows.length)
          : 0,
      categoryTrends: Array.from(categoryMap.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      riskBreakdown: [
        { level: 'Low', count: riskCounts.Low },
        { level: 'Medium', count: riskCounts.Medium },
        { level: 'High', count: riskCounts.High },
        { level: 'Critical', count: riskCounts.Critical },
      ],
      dailyUsage: Array.from(dailyMap.entries()).map(([date, v]) => ({
        date,
        label: v.label,
        count: v.count,
      })),
      users: userRows.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        role: u.role as UserRole,
        createdAt: u.createdAt.toISOString(),
        analysisCount: Number(u.analysisCount ?? 0),
      })),
      recentFeedback: feedbackRows.map((f) => ({
        id: f.id,
        rating: f.rating,
        comments: f.comments,
        createdAt: f.createdAt.toISOString(),
        userEmail: f.userEmail,
        reportCode: f.reportCode ?? null,
      })),
    };
  } catch (error) {
    throw sanitizeDbError('getAdminOverviewData', error);
  }
}

export async function updateUserRoleByAdmin(
  targetUserId: number,
  role: UserRole,
) {
  try {
    const [updated] = await db
      .update(profiles)
      .set({ role })
      .where(eq(profiles.id, targetUserId))
      .returning({
        id: profiles.id,
        fullName: profiles.fullName,
        email: profiles.email,
        role: profiles.role,
      });
    return updated ?? null;
  } catch (error) {
    throw sanitizeDbError('updateUserRoleByAdmin', error);
  }
}
