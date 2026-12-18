import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  role: text('role').notNull().default('user'), // 'user' | 'admin'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const analyses = pgTable(
  'analyses',
  {
    id: serial('id').primaryKey(),
    reportCode: text('report_code').notNull().unique(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    analysisType: text('analysis_type').notNull(), // 'message' | 'url' | 'email' | 'general'
    submittedContent: text('submitted_content').notNull(),
    redactedPreview: text('redacted_preview').notNull(),
    riskScore: integer('risk_score').notNull(),
    riskLevel: text('risk_level').notNull(), // 'Low' | 'Medium' | 'High' | 'Critical'
    threatCategory: text('threat_category').notNull(),
    confidence: text('confidence').notNull(), // 'Low' | 'Medium' | 'High'
    summary: text('summary').notNull(),
    limitations: text('limitations').notNull(),
    ruleSignals: text('rule_signals').notNull().default('[]'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('analyses_user_id_idx').on(table.userId),
    index('analyses_created_at_idx').on(table.createdAt),
    index('analyses_risk_level_idx').on(table.riskLevel),
    index('analyses_type_idx').on(table.analysisType),
  ],
);

export const threatIndicators = pgTable(
  'threat_indicators',
  {
    id: serial('id').primaryKey(),
    analysisId: integer('analysis_id')
      .references(() => analyses.id, { onDelete: 'cascade' })
      .notNull(),
    indicatorName: text('indicator_name').notNull(),
    severity: text('severity').notNull(), // 'Low' | 'Medium' | 'High' | 'Critical'
    evidence: text('evidence').notNull(),
    explanation: text('explanation').notNull(),
  },
  (table) => [index('threat_indicators_analysis_id_idx').on(table.analysisId)],
);

export const recommendations = pgTable(
  'recommendations',
  {
    id: serial('id').primaryKey(),
    analysisId: integer('analysis_id')
      .references(() => analyses.id, { onDelete: 'cascade' })
      .notNull(),
    recommendation: text('recommendation').notNull(),
  },
  (table) => [index('recommendations_analysis_id_idx').on(table.analysisId)],
);

export const feedback = pgTable(
  'feedback',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    analysisId: integer('analysis_id').references(() => analyses.id, {
      onDelete: 'set null',
    }),
    rating: integer('rating').notNull(),
    comments: text('comments').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('feedback_user_id_idx').on(table.userId),
    index('feedback_analysis_id_idx').on(table.analysisId),
  ],
);

export const profilesRelations = relations(profiles, ({ many }) => ({
  analyses: many(analyses),
  feedbackEntries: many(feedback),
}));

export const analysesRelations = relations(analyses, ({ one, many }) => ({
  owner: one(profiles, {
    fields: [analyses.userId],
    references: [profiles.id],
  }),
  indicators: many(threatIndicators),
  recommendationsList: many(recommendations),
  feedbackEntries: many(feedback),
}));

export const threatIndicatorsRelations = relations(threatIndicators, ({ one }) => ({
  analysis: one(analyses, {
    fields: [threatIndicators.analysisId],
    references: [analyses.id],
  }),
}));

export const recommendationsRelations = relations(recommendations, ({ one }) => ({
  analysis: one(analyses, {
    fields: [recommendations.analysisId],
    references: [analyses.id],
  }),
}));

export const feedbackRelations = relations(feedback, ({ one }) => ({
  author: one(profiles, {
    fields: [feedback.userId],
    references: [profiles.id],
  }),
  analysis: one(analyses, {
    fields: [feedback.analysisId],
    references: [analyses.id],
  }),
}));
