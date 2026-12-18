export type AnalysisType = 'message' | 'url' | 'email' | 'general';
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type ConfidenceLevel = 'Low' | 'Medium' | 'High';
export type UserRole = 'user' | 'admin';

export interface ThreatIndicator {
  id?: number;
  name: string;
  severity: RiskLevel;
  evidence: string;
  explanation: string;
}

export interface RuleSignal {
  ruleId: string;
  label: string;
  severity: RiskLevel;
  detail: string;
}

export interface UserProfile {
  id: number;
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AnalysisSummaryItem {
  id: number;
  reportCode: string;
  analysisType: AnalysisType;
  redactedPreview: string;
  riskScore: number;
  riskLevel: RiskLevel;
  threatCategory: string;
  confidence: ConfidenceLevel;
  summary: string;
  createdAt: string;
}

export interface AnalysisReport extends AnalysisSummaryItem {
  submittedContent: string;
  limitations: string;
  ruleSignals: RuleSignal[];
  indicators: ThreatIndicator[];
  recommendations: string[];
}

export interface DashboardStats {
  totalAnalyses: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  averageRiskScore: number;
  riskDistribution: Array<{ level: RiskLevel; count: number }>;
  categoryDistribution: Array<{ category: string; count: number }>;
  activityTrend: Array<{
    date: string;
    label: string;
    total: number;
    highOrCritical: number;
  }>;
  scoreBands: Array<{ band: string; count: number }>;
}

export interface AdminOverview {
  totalUsers: number;
  totalAnalyses: number;
  totalFeedback: number;
  averageScore: number;
  categoryTrends: Array<{ category: string; count: number }>;
  riskBreakdown: Array<{ level: RiskLevel; count: number }>;
  dailyUsage: Array<{ date: string; label: string; count: number }>;
  users: Array<{
    id: number;
    fullName: string;
    email: string;
    role: UserRole;
    createdAt: string;
    analysisCount: number;
  }>;
  recentFeedback: Array<{
    id: number;
    rating: number;
    comments: string;
    createdAt: string;
    userEmail: string;
    reportCode: string | null;
  }>;
}
