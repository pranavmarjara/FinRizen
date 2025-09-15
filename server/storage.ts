import { 
  users,
  financialReports,
  financialMetrics,
  riskAssessments,
  analysisSessions,
  type User, 
  type InsertUser, 
  type FinancialReport, 
  type InsertFinancialReport,
  type FinancialMetric,
  type InsertFinancialMetric,
  type RiskAssessment,
  type InsertRiskAssessment,
  type AnalysisSession,
  type InsertAnalysisSession,
  type AnalysisResult
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, inArray } from "drizzle-orm";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Financial Report methods
  createFinancialReport(report: InsertFinancialReport): Promise<FinancialReport>;
  getFinancialReport(id: string): Promise<FinancialReport | undefined>;
  updateFinancialReport(id: string, updates: Partial<InsertFinancialReport>): Promise<FinancialReport | undefined>;
  getAllFinancialReports(): Promise<FinancialReport[]>;
  deleteFinancialReport(id: string): Promise<void>;
  
  // Financial Metric methods
  createFinancialMetric(metric: InsertFinancialMetric): Promise<FinancialMetric>;
  getMetricsByReportId(reportId: string): Promise<FinancialMetric[]>;
  deleteMetricsByReportId(reportId: string): Promise<void>;
  
  // Risk Assessment methods
  createRiskAssessment(risk: InsertRiskAssessment): Promise<RiskAssessment>;
  getRisksByReportId(reportId: string): Promise<RiskAssessment[]>;
  deleteRisksByReportId(reportId: string): Promise<void>;
  
  // Analysis Session methods
  createAnalysisSession(session: InsertAnalysisSession): Promise<AnalysisSession>;
  getAnalysisSession(id: string): Promise<AnalysisSession | undefined>;
  getLatestAnalysisSession(): Promise<AnalysisSession | undefined>;
  
  // Combined analysis methods
  getCompleteAnalysis(sessionId: string): Promise<AnalysisResult | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private financialReports: Map<string, FinancialReport>;
  private financialMetrics: Map<string, FinancialMetric>;
  private riskAssessments: Map<string, RiskAssessment>;
  private analysisSessions: Map<string, AnalysisSession>;

  constructor() {
    this.users = new Map();
    this.financialReports = new Map();
    this.financialMetrics = new Map();
    this.riskAssessments = new Map();
    this.analysisSessions = new Map();
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Financial Report methods
  async createFinancialReport(insertReport: InsertFinancialReport): Promise<FinancialReport> {
    const id = randomUUID();
    const report: FinancialReport = { 
      ...insertReport,
      id, 
      uploadedAt: new Date(),
      status: insertReport.status || "uploaded",
      extractedData: insertReport.extractedData || null,
      processingError: insertReport.processingError || null
    };
    this.financialReports.set(id, report);
    return report;
  }

  async getFinancialReport(id: string): Promise<FinancialReport | undefined> {
    return this.financialReports.get(id);
  }

  async updateFinancialReport(id: string, updates: Partial<InsertFinancialReport>): Promise<FinancialReport | undefined> {
    const existing = this.financialReports.get(id);
    if (!existing) return undefined;
    
    const updated: FinancialReport = { ...existing, ...updates };
    this.financialReports.set(id, updated);
    return updated;
  }

  async getAllFinancialReports(): Promise<FinancialReport[]> {
    return Array.from(this.financialReports.values())
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  }

  async deleteFinancialReport(id: string): Promise<void> {
    this.financialReports.delete(id);
  }

  // Financial Metric methods
  async createFinancialMetric(insertMetric: InsertFinancialMetric): Promise<FinancialMetric> {
    const id = randomUUID();
    const metric: FinancialMetric = { 
      ...insertMetric,
      id, 
      calculatedAt: new Date(),
      value: insertMetric.value || null,
      change: insertMetric.change || null,
      status: insertMetric.status || null,
      stringValue: insertMetric.stringValue || null,
      description: insertMetric.description || null
    };
    this.financialMetrics.set(id, metric);
    return metric;
  }

  async getMetricsByReportId(reportId: string): Promise<FinancialMetric[]> {
    return Array.from(this.financialMetrics.values())
      .filter(metric => metric.reportId === reportId);
  }

  async deleteMetricsByReportId(reportId: string): Promise<void> {
    const toDelete: string[] = [];
    this.financialMetrics.forEach((metric, id) => {
      if (metric.reportId === reportId) {
        toDelete.push(id);
      }
    });
    toDelete.forEach(id => this.financialMetrics.delete(id));
  }

  // Risk Assessment methods
  async createRiskAssessment(insertRisk: InsertRiskAssessment): Promise<RiskAssessment> {
    const id = randomUUID();
    const risk: RiskAssessment = { 
      ...insertRisk,
      id, 
      detectedAt: new Date(),
      impact: insertRisk.impact || null,
      recommendation: insertRisk.recommendation || null,
      resolved: insertRisk.resolved || false
    };
    this.riskAssessments.set(id, risk);
    return risk;
  }

  async getRisksByReportId(reportId: string): Promise<RiskAssessment[]> {
    return Array.from(this.riskAssessments.values())
      .filter(risk => risk.reportId === reportId);
  }

  async deleteRisksByReportId(reportId: string): Promise<void> {
    const toDelete: string[] = [];
    this.riskAssessments.forEach((risk, id) => {
      if (risk.reportId === reportId) {
        toDelete.push(id);
      }
    });
    toDelete.forEach(id => this.riskAssessments.delete(id));
  }

  // Analysis Session methods
  async createAnalysisSession(insertSession: InsertAnalysisSession): Promise<AnalysisSession> {
    const id = randomUUID();
    const now = new Date();
    const session: AnalysisSession = { 
      ...insertSession,
      id, 
      createdAt: now,
      updatedAt: now,
      overallScore: insertSession.overallScore || null,
      liquidityScore: insertSession.liquidityScore || null,
      profitabilityScore: insertSession.profitabilityScore || null,
      debtScore: insertSession.debtScore || null,
      summary: insertSession.summary || null,
      recommendations: insertSession.recommendations || null
    };
    this.analysisSessions.set(id, session);
    return session;
  }

  async getAnalysisSession(id: string): Promise<AnalysisSession | undefined> {
    return this.analysisSessions.get(id);
  }

  async getLatestAnalysisSession(): Promise<AnalysisSession | undefined> {
    const sessions = Array.from(this.analysisSessions.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return sessions[0];
  }

  // Combined analysis methods
  async getCompleteAnalysis(sessionId: string): Promise<AnalysisResult | undefined> {
    const session = await this.getAnalysisSession(sessionId);
    if (!session) return undefined;

    const reportIds = session.reportIds || [];
    const reports: FinancialReport[] = [];
    const metrics: FinancialMetric[] = [];
    const risks: RiskAssessment[] = [];

    for (const reportId of reportIds) {
      const report = await this.getFinancialReport(reportId);
      if (report) {
        reports.push(report);
        const reportMetrics = await this.getMetricsByReportId(reportId);
        const reportRisks = await this.getRisksByReportId(reportId);
        metrics.push(...reportMetrics);
        risks.push(...reportRisks);
      }
    }

    return {
      session,
      reports,
      metrics,
      risks
    };
  }
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }
  
  // Financial Report methods
  async createFinancialReport(insertReport: InsertFinancialReport): Promise<FinancialReport> {
    const [report] = await db
      .insert(financialReports)
      .values(insertReport)
      .returning();
    return report;
  }

  async getFinancialReport(id: string): Promise<FinancialReport | undefined> {
    const [report] = await db.select().from(financialReports).where(eq(financialReports.id, id));
    return report || undefined;
  }

  async updateFinancialReport(id: string, updates: Partial<InsertFinancialReport>): Promise<FinancialReport | undefined> {
    const [updated] = await db
      .update(financialReports)
      .set(updates)
      .where(eq(financialReports.id, id))
      .returning();
    return updated || undefined;
  }

  async getAllFinancialReports(): Promise<FinancialReport[]> {
    return await db
      .select()
      .from(financialReports)
      .orderBy(desc(financialReports.uploadedAt));
  }

  async deleteFinancialReport(id: string): Promise<void> {
    await db
      .delete(financialReports)
      .where(eq(financialReports.id, id));
  }
  
  // Financial Metric methods
  async createFinancialMetric(insertMetric: InsertFinancialMetric): Promise<FinancialMetric> {
    const [metric] = await db
      .insert(financialMetrics)
      .values(insertMetric)
      .returning();
    return metric;
  }

  async getMetricsByReportId(reportId: string): Promise<FinancialMetric[]> {
    return await db
      .select()
      .from(financialMetrics)
      .where(eq(financialMetrics.reportId, reportId));
  }

  async deleteMetricsByReportId(reportId: string): Promise<void> {
    await db
      .delete(financialMetrics)
      .where(eq(financialMetrics.reportId, reportId));
  }
  
  // Risk Assessment methods
  async createRiskAssessment(insertRisk: InsertRiskAssessment): Promise<RiskAssessment> {
    const [risk] = await db
      .insert(riskAssessments)
      .values(insertRisk)
      .returning();
    return risk;
  }

  async getRisksByReportId(reportId: string): Promise<RiskAssessment[]> {
    return await db
      .select()
      .from(riskAssessments)
      .where(eq(riskAssessments.reportId, reportId));
  }

  async deleteRisksByReportId(reportId: string): Promise<void> {
    await db
      .delete(riskAssessments)
      .where(eq(riskAssessments.reportId, reportId));
  }
  
  // Analysis Session methods
  async createAnalysisSession(insertSession: InsertAnalysisSession): Promise<AnalysisSession> {
    const [session] = await db
      .insert(analysisSessions)
      .values(insertSession)
      .returning();
    return session;
  }

  async getAnalysisSession(id: string): Promise<AnalysisSession | undefined> {
    const [session] = await db.select().from(analysisSessions).where(eq(analysisSessions.id, id));
    return session || undefined;
  }

  async getLatestAnalysisSession(): Promise<AnalysisSession | undefined> {
    const [session] = await db
      .select()
      .from(analysisSessions)
      .orderBy(desc(analysisSessions.createdAt))
      .limit(1);
    return session || undefined;
  }
  
  // Combined analysis methods
  async getCompleteAnalysis(sessionId: string): Promise<AnalysisResult | undefined> {
    const session = await this.getAnalysisSession(sessionId);
    if (!session) return undefined;

    const reportIds = session.reportIds || [];
    
    // Get all reports
    const reports = reportIds.length > 0 
      ? await db.select().from(financialReports).where(inArray(financialReports.id, reportIds))
      : [];
    
    // Get all metrics for these reports
    const metrics = reportIds.length > 0 
      ? await db.select().from(financialMetrics).where(inArray(financialMetrics.reportId, reportIds))
      : [];
    
    // Get all risks for these reports
    const risks = reportIds.length > 0 
      ? await db.select().from(riskAssessments).where(inArray(riskAssessments.reportId, reportIds))
      : [];

    return {
      session,
      reports,
      metrics,
      risks
    };
  }
}

export const storage = new DatabaseStorage();

// Helper functions for financial calculations
export const FinancialCalculations = {
  // Calculate percentage change
  calculateChange: (current: number, previous: number): number => {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  },
  
  // Determine trend based on change
  getTrend: (change: number): 'up' | 'down' | 'neutral' => {
    if (change > 5) return 'up';
    if (change < -5) return 'down';
    return 'neutral';
  },
  
  // Determine status based on metric type and value
  getStatus: (metricType: string, value: number, change?: number): 'good' | 'warning' | 'danger' => {
    // Basic heuristics - can be enhanced with more sophisticated rules
    switch (metricType) {
      case 'cash_runway':
        if (value > 12) return 'good';
        if (value > 6) return 'warning';
        return 'danger';
      case 'burn_rate':
        if (change && change < -10) return 'good'; // Decreasing burn rate is good
        if (change && change > 20) return 'danger'; // Increasing burn rate is bad
        return 'warning';
      case 'revenue_growth':
        if (change && change > 15) return 'good';
        if (change && change < 0) return 'danger';
        return 'warning';
      default:
        return 'good';
    }
  }
};
