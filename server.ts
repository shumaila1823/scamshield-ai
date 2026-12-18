import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createFeedbackEntry,
  deleteAnalysisForUser,
  getAdminOverviewData,
  getAnalysisByIdForUser,
  getDashboardStatsForUser,
  getOrCreateProfile,
  listAnalysesForUser,
  saveAnalysisReport,
  updateProfileName,
  updateUserRoleByAdmin,
} from './src/db/queries.ts';
import { analyzeSubmission, AnalyzerServiceError } from './src/server/analyzer.ts';
import { createPool } from './src/db/index.ts';
import type { AnalysisType } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Trust reverse proxy headers for accurate rate limiting behind Cloud Run
app.set('trust proxy', 1);

// Security headers compatible with AI Studio iframe embedding and Firebase Google Sign-In popup
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    frameguard: false,
  }),
);

// Strict JSON body size limit
app.use(express.json({ limit: '100kb' }));

// Global API rate limiter
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

// Dedicated analysis endpoint rate limiter
const analyzeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Analysis rate limit reached. Please wait a minute before submitting again.' },
});

app.use('/api', apiLimiter);

// Validation schemas
const analyzeSchema = z.object({
  content: z
    .string()
    .trim()
    .min(4, 'Please enter at least 4 characters to analyze.')
    .max(15000, 'Submission exceeds the 15,000-character limit.'),
  redactSensitive: z.boolean().optional().default(true),
});

const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters.')
    .max(80, 'Display name cannot exceed 80 characters.'),
});

const feedbackSchema = z.object({
  analysisId: z.number().int().positive().nullable().optional(),
  rating: z.number().int().min(1).max(5),
  comments: z
    .string()
    .trim()
    .min(3, 'Please include a brief comment.')
    .max(1000, 'Feedback comment is too long.'),
});

const roleUpdateSchema = z.object({
  role: z.enum(['user', 'admin']),
});

// Health endpoint (no eager DB probe)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// Helper: resolve profile from verified Firebase token
async function resolveUserProfile(req: AuthRequest) {
  const token = req.user!;
  return getOrCreateProfile(
    token.uid,
    token.email ?? '',
    token.name as string | undefined,
  );
}

// Authenticated Profile Routes
app.get('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await resolveUserProfile(req);
    res.json({ profile });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to load profile.',
    });
  }
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update.' });
    return;
  }
  try {
    await resolveUserProfile(req);
    const updated = await updateProfileName(req.user!.uid, parsed.data.fullName);
    if (!updated) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json({ profile: updated });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to update profile.',
    });
  }
});

// Shared Threat Analysis Handler
function createAnalyzeHandler(analysisType: AnalysisType) {
  return async (req: AuthRequest, res: Response) => {
    const parsed = analyzeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid analysis submission.',
      });
      return;
    }

    try {
      const profile = await resolveUserProfile(req);
      const assessment = await analyzeSubmission(
        analysisType,
        parsed.data.content,
        parsed.data.redactSensitive,
      );

      const savedReport = await saveAnalysisReport({
        userId: profile.id,
        reportCode: assessment.reportCode,
        analysisType,
        submittedContent: assessment.redactedContent,
        redactedPreview: assessment.redactedPreview,
        riskScore: assessment.risk_score,
        riskLevel: assessment.risk_level,
        threatCategory: assessment.threat_category,
        confidence: assessment.confidence,
        summary: assessment.summary,
        limitations: assessment.limitations,
        ruleSignals: assessment.ruleSignals,
        indicators: assessment.indicators,
        recommendationsList: assessment.recommendations,
      });

      res.status(201).json({ report: savedReport });
    } catch (error) {
      const status =
        error instanceof AnalyzerServiceError ? error.statusCode : 500;
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to complete security analysis right now.';
      console.error(`Analysis failed (${analysisType}): status=${status}`);
      res.status(status).json({ error: message });
    }
  };
}

app.post('/api/analyze/message', requireAuth, analyzeLimiter, createAnalyzeHandler('message'));
app.post('/api/analyze/url', requireAuth, analyzeLimiter, createAnalyzeHandler('url'));
app.post('/api/analyze/email', requireAuth, analyzeLimiter, createAnalyzeHandler('email'));
app.post('/api/analyze/general', requireAuth, analyzeLimiter, createAnalyzeHandler('general'));

// Analysis History & Report CRUD
app.get('/api/analyses', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await resolveUserProfile(req);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const riskLevel = typeof req.query.riskLevel === 'string' ? req.query.riskLevel : undefined;
    const analysisType = typeof req.query.type === 'string' ? req.query.type : undefined;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;
    const page = Number(req.query.page || 1) || 1;
    const pageSize = Number(req.query.pageSize || 12) || 12;

    const result = await listAnalysesForUser({
      userId: profile.id,
      search,
      riskLevel,
      analysisType,
      dateFrom,
      dateTo,
      page,
      pageSize,
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to load analysis history.',
    });
  }
});

app.get('/api/analyses/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid report identifier.' });
    return;
  }
  try {
    const profile = await resolveUserProfile(req);
    const report = await getAnalysisByIdForUser(id, profile.id);
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    res.json({ report });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to load report.',
    });
  }
});

app.delete('/api/analyses/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid report identifier.' });
    return;
  }
  try {
    const profile = await resolveUserProfile(req);
    const deleted = await deleteAnalysisForUser(id, profile.id);
    if (!deleted) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to delete report.',
    });
  }
});

// Dashboard Stats & Activity
app.get('/api/dashboard/stats', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await resolveUserProfile(req);
    const stats = await getDashboardStatsForUser(profile.id);
    res.json({ stats });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to load dashboard statistics.',
    });
  }
});

app.get('/api/dashboard/activity', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await resolveUserProfile(req);
    const result = await listAnalysesForUser({
      userId: profile.id,
      page: 1,
      pageSize: 8,
    });
    res.json({ activity: result.items });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to load recent activity.',
    });
  }
});

// Feedback submission
app.post('/api/feedback', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = feedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid feedback submission.',
    });
    return;
  }
  try {
    const profile = await resolveUserProfile(req);
    const created = await createFeedbackEntry({
      userId: profile.id,
      analysisId: parsed.data.analysisId ?? null,
      rating: parsed.data.rating,
      comments: parsed.data.comments,
    });
    if (!created) {
      res.status(404).json({ error: 'Referenced analysis report not found.' });
      return;
    }
    res.status(201).json({ feedback: created });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to submit feedback.',
    });
  }
});

// Admin-only routes (aggregate & privacy-safe)
app.get('/api/admin/overview', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await resolveUserProfile(req);
    if (profile.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    const overview = await getAdminOverviewData();
    res.json({ overview });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to load admin overview.',
    });
  }
});

app.patch('/api/admin/users/:id/role', requireAuth, async (req: AuthRequest, res: Response) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }
  const parsed = roleUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid role value.' });
    return;
  }
  try {
    const profile = await resolveUserProfile(req);
    if (profile.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    if (targetId === profile.id && parsed.data.role !== 'admin') {
      res.status(400).json({ error: 'You cannot revoke your own administrator role.' });
      return;
    }
    const updated = await updateUserRoleByAdmin(targetId, parsed.data.role);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unable to update user role.',
    });
  }
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error fallback for malformed JSON / payload limit
app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload is too large.' });
    return;
  }
  if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    res.status(400).json({ error: 'Malformed JSON request body.' });
    return;
  }
  console.error('Unhandled server error:', err.message);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamShield AI server listening on port ${PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      try {
        await createPool().end();
      } catch {
        // Ignore pool close errors on shutdown
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
