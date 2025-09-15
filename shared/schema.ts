import { sql } from "drizzle-orm";
import { pgTable, text, varchar, doublePrecision, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Financial Reports Table
export const financialReports = pgTable("financial_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  fileType: text("file_type").notNull(), // pdf, xlsx, xls, csv
  fileSize: integer("file_size").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  status: text("status").notNull().default("uploaded"), // uploaded, processing, processed, failed
  extractedData: jsonb("extracted_data"), // Raw extracted financial data
  processingError: text("processing_error"),
});

// Financial Metrics Table
export const financialMetrics = pgTable("financial_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reportId: varchar("report_id").references(() => financialReports.id).notNull(),
  metricType: text("metric_type").notNull(), // revenue_growth, burn_rate, cash_runway, etc.
  value: doublePrecision("value"),
  stringValue: text("string_value"), // For non-numeric values like "18 months"
  change: doublePrecision("change"), // Percentage change
  trend: text("trend").notNull(), // up, down, neutral
  status: text("status"), // good, warning, danger
  description: text("description"),
  calculatedAt: timestamp("calculated_at").defaultNow().notNull(),
});

// Risk Assessments Table
export const riskAssessments = pgTable("risk_assessments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reportId: varchar("report_id").references(() => financialReports.id).notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  severity: text("severity").notNull(), // low, medium, high, critical
  category: text("category").notNull(), // liquidity, profitability, debt, operational
  impact: text("impact"),
  recommendation: text("recommendation"),
  detectedAt: timestamp("detected_at").defaultNow().notNull(),
  resolved: boolean("resolved").default(false),
});

// Analysis Sessions Table
export const analysisSessions = pgTable("analysis_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reportIds: text("report_ids").array().notNull(), // Array of report IDs analyzed together
  overallScore: integer("overall_score"), // 1-100 financial health score
  liquidityScore: integer("liquidity_score"),
  profitabilityScore: integer("profitability_score"),
  debtScore: integer("debt_score"),
  summary: text("summary"),
  recommendations: text("recommendations").array(), // Array of recommendations
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Insert Schemas
export const insertFinancialReportSchema = createInsertSchema(financialReports)
  .omit({ id: true, uploadedAt: true })
  .extend({
    status: z.string().default("uploaded"),
    extractedData: z.any().optional(),
    processingError: z.string().optional(),
  });

export const insertFinancialMetricSchema = createInsertSchema(financialMetrics).omit({
  id: true,
  calculatedAt: true,
}).extend({
  value: z.number().optional(),
  change: z.number().optional(),
  status: z.string().optional(),
  description: z.string().optional(),
});

export const insertRiskAssessmentSchema = createInsertSchema(riskAssessments).omit({
  id: true,
  detectedAt: true,
}).extend({
  impact: z.string().optional(),
  recommendation: z.string().optional(),
  resolved: z.boolean().default(false),
});

export const insertAnalysisSessionSchema = createInsertSchema(analysisSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  overallScore: z.number().optional(),
  liquidityScore: z.number().optional(),
  profitabilityScore: z.number().optional(),
  debtScore: z.number().optional(),
  summary: z.string().optional(),
  recommendations: z.array(z.string()).optional(),
});

// Types
export type InsertFinancialReport = z.infer<typeof insertFinancialReportSchema>;
export type FinancialReport = typeof financialReports.$inferSelect;

export type InsertFinancialMetric = z.infer<typeof insertFinancialMetricSchema>;
export type FinancialMetric = typeof financialMetrics.$inferSelect;

export type InsertRiskAssessment = z.infer<typeof insertRiskAssessmentSchema>;
export type RiskAssessment = typeof riskAssessments.$inferSelect;

export type InsertAnalysisSession = z.infer<typeof insertAnalysisSessionSchema>;
export type AnalysisSession = typeof analysisSessions.$inferSelect;

// Additional types for frontend
export interface AnalysisResult {
  session: AnalysisSession;
  metrics: FinancialMetric[];
  risks: RiskAssessment[];
  reports: FinancialReport[];
}

// Frontend-compatible metric interface
export interface MetricDisplay {
  title: string;
  value: string;
  change?: number;
  trend: 'up' | 'down' | 'neutral';
  status?: 'good' | 'warning' | 'danger';
  description?: string;
}

// Frontend-compatible risk interface
export interface RiskDisplay {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'liquidity' | 'profitability' | 'debt' | 'operational';
  impact?: string;
  recommendation?: string;
}
