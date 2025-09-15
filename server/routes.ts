import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { storage, FinancialCalculations } from "./storage";
import { 
  insertFinancialReportSchema,
  insertFinancialMetricSchema,
  insertRiskAssessmentSchema,
  insertAnalysisSessionSchema,
  type FinancialReport,
  type FinancialMetric,
  type RiskAssessment,
  type AnalysisSession
} from "@shared/schema";
import { fromZodError } from "zod-validation-error";

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, Excel, and CSV files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Financial Reports API
  
  // Upload financial document
  app.post('/api/reports/upload', upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const reportData = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        status: 'uploaded',
      };

      const validation = insertFinancialReportSchema.safeParse(reportData);
      if (!validation.success) {
        await fs.unlink(req.file.path); // Clean up uploaded file
        return res.status(400).json({ 
          error: fromZodError(validation.error).toString() 
        });
      }

      const report = await storage.createFinancialReport(validation.data);
      
      // Start processing asynchronously
      processDocument(report.id, req.file.path);
      
      res.json(report);
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Upload failed' });
    }
  });

  // Get all financial reports
  app.get('/api/reports', async (req, res) => {
    try {
      const reports = await storage.getAllFinancialReports();
      res.json(reports);
    } catch (error) {
      console.error('Get reports error:', error);
      res.status(500).json({ error: 'Failed to fetch reports' });
    }
  });

  // Get specific financial report
  app.get('/api/reports/:id', async (req, res) => {
    try {
      const report = await storage.getFinancialReport(req.params.id);
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      res.json(report);
    } catch (error) {
      console.error('Get report error:', error);
      res.status(500).json({ error: 'Failed to fetch report' });
    }
  });

  // Get metrics for a report
  app.get('/api/reports/:id/metrics', async (req, res) => {
    try {
      const metrics = await storage.getMetricsByReportId(req.params.id);
      res.json(metrics);
    } catch (error) {
      console.error('Get metrics error:', error);
      res.status(500).json({ error: 'Failed to fetch metrics' });
    }
  });

  // Get risks for a report
  app.get('/api/reports/:id/risks', async (req, res) => {
    try {
      const risks = await storage.getRisksByReportId(req.params.id);
      res.json(risks);
    } catch (error) {
      console.error('Get risks error:', error);
      res.status(500).json({ error: 'Failed to fetch risks' });
    }
  });

  // Analysis Sessions API
  
  // Get latest analysis session
  app.get('/api/analysis/latest', async (req, res) => {
    try {
      const session = await storage.getLatestAnalysisSession();
      if (!session) {
        return res.status(404).json({ error: 'No analysis found' });
      }
      
      const completeAnalysis = await storage.getCompleteAnalysis(session.id);
      res.json(completeAnalysis);
    } catch (error) {
      console.error('Get latest analysis error:', error);
      res.status(500).json({ error: 'Failed to fetch analysis' });
    }
  });

  // Get specific analysis session
  app.get('/api/analysis/:id', async (req, res) => {
    try {
      const analysis = await storage.getCompleteAnalysis(req.params.id);
      if (!analysis) {
        return res.status(404).json({ error: 'Analysis not found' });
      }
      res.json(analysis);
    } catch (error) {
      console.error('Get analysis error:', error);
      res.status(500).json({ error: 'Failed to fetch analysis' });
    }
  });

  // Manual analysis trigger
  app.post('/api/analysis/trigger', async (req, res) => {
    try {
      const { reportIds } = req.body;
      
      if (!Array.isArray(reportIds) || reportIds.length === 0) {
        return res.status(400).json({ error: 'Report IDs required' });
      }

      // Verify all reports exist
      const reports = [];
      for (const id of reportIds) {
        const report = await storage.getFinancialReport(id);
        if (!report) {
          return res.status(404).json({ error: `Report ${id} not found` });
        }
        reports.push(report);
      }

      // Generate analysis session
      const sessionId = await generateAnalysisSession(reportIds);
      const analysis = await storage.getCompleteAnalysis(sessionId);
      
      res.json(analysis);
    } catch (error) {
      console.error('Trigger analysis error:', error);
      res.status(500).json({ error: 'Failed to trigger analysis' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Document processing function
async function processDocument(reportId: string, filePath: string): Promise<void> {
  try {
    // Update status to processing
    await storage.updateFinancialReport(reportId, { status: 'processing' });

    // Simulate document parsing (in real implementation, this would use PDF/Excel parsers)
    const mockExtractedData = {
      revenue: {
        current: 1500000,
        previous: 1200000,
        currency: 'USD'
      },
      expenses: {
        current: 1100000,
        previous: 900000,
        currency: 'USD'
      },
      cash: {
        current: 800000,
        previous: 650000,
        currency: 'USD'
      },
      burn_rate: {
        monthly: 85000,
        currency: 'USD'
      }
    };

    // Update with extracted data
    await storage.updateFinancialReport(reportId, {
      status: 'processed',
      extractedData: mockExtractedData
    });

    // Calculate financial metrics
    await calculateAndStoreMetrics(reportId, mockExtractedData);
    
    // Detect and store risks
    await detectAndStoreRisks(reportId, mockExtractedData);

    // Generate analysis session for this report
    await generateAnalysisSession([reportId]);

    // Clean up uploaded file
    await fs.unlink(filePath);
    
  } catch (error) {
    console.error('Document processing error:', error);
    await storage.updateFinancialReport(reportId, {
      status: 'failed',
      processingError: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Calculate and store financial metrics
async function calculateAndStoreMetrics(reportId: string, data: any): Promise<void> {
  const metrics = [];

  if (data.revenue) {
    const revenueGrowth = FinancialCalculations.calculateChange(
      data.revenue.current,
      data.revenue.previous
    );
    
    metrics.push({
      reportId,
      metricType: 'revenue_growth',
      value: revenueGrowth,
      change: revenueGrowth,
      trend: FinancialCalculations.getTrend(revenueGrowth),
      status: FinancialCalculations.getStatus('revenue_growth', revenueGrowth, revenueGrowth),
      description: `Revenue growth: ${revenueGrowth.toFixed(1)}%`
    });
  }

  if (data.cash && data.burn_rate) {
    const runway = data.cash.current / data.burn_rate.monthly;
    
    metrics.push({
      reportId,
      metricType: 'cash_runway',
      value: runway,
      stringValue: `${runway.toFixed(1)} months`,
      trend: runway > 12 ? 'up' : runway > 6 ? 'neutral' : 'down',
      status: FinancialCalculations.getStatus('cash_runway', runway),
      description: `Cash runway: ${runway.toFixed(1)} months`
    });
  }

  if (data.burn_rate) {
    metrics.push({
      reportId,
      metricType: 'burn_rate',
      value: data.burn_rate.monthly,
      trend: 'neutral',
      status: 'warning',
      description: `Monthly burn rate: $${data.burn_rate.monthly.toLocaleString()}`
    });
  }

  // Store all metrics
  for (const metric of metrics) {
    await storage.createFinancialMetric(metric);
  }
}

// Detect and store financial risks
async function detectAndStoreRisks(reportId: string, data: any): Promise<void> {
  const risks = [];

  // Cash runway risk
  if (data.cash && data.burn_rate) {
    const runway = data.cash.current / data.burn_rate.monthly;
    
    if (runway < 6) {
      risks.push({
        reportId,
        title: 'Critical Cash Runway',
        description: `Cash will run out in ${runway.toFixed(1)} months at current burn rate`,
        severity: runway < 3 ? 'critical' : 'high',
        category: 'liquidity',
        impact: 'Company may face insolvency within 6 months',
        recommendation: 'Immediate cost reduction or fundraising required'
      });
    }
  }

  // High burn rate risk
  if (data.burn_rate && data.revenue) {
    const burnToRevenueRatio = data.burn_rate.monthly / (data.revenue.current / 12);
    
    if (burnToRevenueRatio > 0.8) {
      risks.push({
        reportId,
        title: 'High Burn Rate',
        description: 'Monthly burn rate exceeds 80% of monthly revenue',
        severity: 'medium',
        category: 'operational',
        impact: 'Unsustainable spending patterns affecting cash position',
        recommendation: 'Review operational expenses and optimize cost structure'
      });
    }
  }

  // Store all risks
  for (const risk of risks) {
    await storage.createRiskAssessment(risk);
  }
}

// Generate comprehensive analysis session
async function generateAnalysisSession(reportIds: string[]): Promise<string> {
  // Calculate overall scores based on metrics
  let liquidityScore = 70;
  let profitabilityScore = 60;
  let debtScore = 80;
  
  // Get metrics for scoring
  for (const reportId of reportIds) {
    const metrics = await storage.getMetricsByReportId(reportId);
    const risks = await storage.getRisksByReportId(reportId);
    
    // Adjust scores based on metrics and risks
    for (const risk of risks) {
      if (risk.category === 'liquidity') {
        liquidityScore -= risk.severity === 'critical' ? 30 : 20;
      }
    }
  }

  const overallScore = Math.round((liquidityScore + profitabilityScore + debtScore) / 3);
  
  const session = await storage.createAnalysisSession({
    reportIds,
    overallScore,
    liquidityScore,
    profitabilityScore,
    debtScore,
    summary: generateSummary(overallScore),
    recommendations: generateRecommendations(overallScore, liquidityScore, profitabilityScore)
  });

  return session.id;
}

// Generate analysis summary
function generateSummary(score: number): string {
  if (score >= 80) {
    return 'Strong financial health with stable metrics and low risk indicators.';
  } else if (score >= 60) {
    return 'Moderate financial health with some areas requiring attention.';
  } else if (score >= 40) {
    return 'Weak financial position with significant risks identified.';
  } else {
    return 'Critical financial situation requiring immediate action.';
  }
}

// Generate recommendations
function generateRecommendations(overall: number, liquidity: number, profitability: number): string[] {
  const recommendations = [];
  
  if (liquidity < 50) {
    recommendations.push('Improve cash flow management and extend runway');
    recommendations.push('Consider emergency fundraising or cost reduction');
  }
  
  if (profitability < 50) {
    recommendations.push('Focus on revenue growth and margin improvement');
    recommendations.push('Review pricing strategy and operational efficiency');
  }
  
  if (overall < 60) {
    recommendations.push('Implement regular financial monitoring and reporting');
    recommendations.push('Develop contingency plans for various scenarios');
  }
  
  return recommendations;
}
