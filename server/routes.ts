import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
// PDF parsing will use dynamic import to avoid ES module issues
import XLSX from "xlsx";
import { parse as csvParse } from "csv-parse";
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

  // Delete a financial report
  app.delete('/api/reports/:id', async (req, res) => {
    try {
      const reportId = req.params.id;
      
      // Check if report exists
      const report = await storage.getFinancialReport(reportId);
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }

      // Delete associated metrics and risks first
      await storage.deleteMetricsByReportId(reportId);
      await storage.deleteRisksByReportId(reportId);
      
      // Delete the report
      await storage.deleteFinancialReport(reportId);
      
      res.json({ success: true, message: 'Report deleted successfully' });
    } catch (error) {
      console.error('Delete report error:', error);
      res.status(500).json({ error: 'Failed to delete report' });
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

    // Get file type for processing
    const report = await storage.getFinancialReport(reportId);
    if (!report) {
      throw new Error('Report not found');
    }

    // Parse document based on file type
    const extractedData = await parseDocument(filePath, report.fileType);

    // Update with extracted data
    await storage.updateFinancialReport(reportId, {
      status: 'processed',
      extractedData: extractedData
    });

    // Calculate financial metrics
    await calculateAndStoreMetrics(reportId, extractedData);
    
    // Detect and store risks
    await detectAndStoreRisks(reportId, extractedData);

    // Generate analysis session for this report
    await generateAnalysisSession([reportId]);

    
  } catch (error) {
    console.error('Document processing error:', error);
    await storage.updateFinancialReport(reportId, {
      status: 'failed',
      processingError: error instanceof Error ? error.message : 'Unknown error'
    });
  } finally {
    // Always clean up uploaded file
    try {
      await fs.unlink(filePath);
    } catch (unlinkError) {
      console.error('Failed to delete uploaded file:', unlinkError);
    }
  }
}

// Calculate and store financial metrics
async function calculateAndStoreMetrics(reportId: string, data: any): Promise<void> {
  console.log('calculateAndStoreMetrics called with data:', JSON.stringify(data, null, 2));
  const metrics = [];
  
  // Validate and structure key financial data
  const revenueData = FinancialDataValidator.validateMetricData(data.revenue);
  const cashData = FinancialDataValidator.validateMetricData(data.cash);
  const expensesData = FinancialDataValidator.validateMetricData(data.expenses);
  
  console.log('Validated data structures:', {
    revenueData,
    cashData, 
    expensesData
  });
  
  // Normalize burn rate data shape - extractors use {monthly, currency} but we need {current, previous}
  let burnRateData = null;
  if (data.burn_rate) {
    burnRateData = FinancialDataValidator.normalizeBurnRateData(data.burn_rate);
  }
  
  // Calculate burn rate if we don't have it and have necessary data
  if (!burnRateData && (expensesData.current !== null || revenueData.current !== null)) {
    const calculatedBurnRate = FinancialDataValidator.calculateBurnRateFromAnnualData(data.revenue, data.expenses);
    if (calculatedBurnRate) {
      burnRateData = { current: calculatedBurnRate.monthly, previous: null, currency: 'USD' };
    }
  }

  // Revenue Growth Metric
  if (revenueData.current !== null) {
    const revenueGrowth = FinancialDataValidator.safeCalculateChange(revenueData.current, revenueData.previous);
    
    if (revenueGrowth !== null) {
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
    
    // Also store current revenue as a metric
    metrics.push({
      reportId,
      metricType: 'current_revenue',
      value: revenueData.current,
      trend: 'neutral',
      status: 'good',
      description: `Current revenue: $${revenueData.current.toLocaleString()}`
    });
  }

  // Cash Runway Metric
  if (cashData.current !== null && burnRateData?.current !== null) {
    const runway = FinancialDataValidator.safeCalculateRunway(cashData.current, burnRateData.current);
    
    if (runway !== null) {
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
  } else if (cashData.current !== null) {
    // Store current cash position even if we can't calculate runway
    try {
      metrics.push({
        reportId,
        metricType: 'current_cash',
        value: cashData.current,
        trend: 'neutral',
        status: 'good',
        description: `Current cash: $${cashData.current.toLocaleString()}`
      });
      console.log('Successfully added current_cash metric');
    } catch (error) {
      console.error('Error adding current_cash metric:', error);
      console.error('cashData:', cashData);
    }
  }

  // Burn Rate Metric
  if (burnRateData && burnRateData.current !== null) {
    const burnChange = FinancialDataValidator.safeCalculateChange(burnRateData.current, burnRateData.previous);
    
    metrics.push({
      reportId,
      metricType: 'burn_rate',
      value: burnRateData.current,
      change: burnChange,
      trend: burnChange !== null ? FinancialCalculations.getTrend(-burnChange) : 'neutral', // Negative because lower burn is better
      status: FinancialCalculations.getStatus('burn_rate', burnRateData.current, burnChange || 0),
      description: `Monthly burn rate: $${Math.abs(burnRateData.current).toLocaleString()}`
    });
  }

  // Expense Ratio Metric (if we have both revenue and expenses)
  // Note: Both revenue and expenses are expected to be annual figures from extractors,
  // so the ratio calculation is correct without unit conversion
  if (revenueData.current !== null && expensesData.current !== null && revenueData.current > 0) {
    const expenseRatio = (expensesData.current / revenueData.current) * 100;
    if (isFinite(expenseRatio) && expenseRatio >= 0) {
      metrics.push({
        reportId,
        metricType: 'expense_ratio',
        value: expenseRatio,
        trend: expenseRatio > 80 ? 'down' : expenseRatio < 50 ? 'up' : 'neutral',
        status: expenseRatio > 90 ? 'danger' : expenseRatio > 75 ? 'warning' : 'good',
        description: `Expense ratio: ${expenseRatio.toFixed(1)}% of revenue`
      });
    }
  }

  // Store all valid metrics
  console.log(`About to store ${metrics.length} metrics`);
  for (const metric of metrics) {
    // Additional safety check - ensure no NaN values make it to storage
    if (metric.value !== null && (!isFinite(metric.value) || isNaN(metric.value))) {
      console.warn(`Skipping invalid metric ${metric.metricType} with value ${metric.value}`);
      continue;
    }
    
    try {
      console.log(`Storing metric: ${metric.metricType}`);
      await storage.createFinancialMetric(metric);
      console.log(`Successfully stored metric: ${metric.metricType}`);
    } catch (error) {
      console.error(`Error storing metric ${metric.metricType}:`, error);
    }
  }
  
  console.log(`Generated ${metrics.length} financial metrics for report ${reportId}`);
  
  // Log data validation summary for debugging
  console.log(`Generated ${metrics.length} financial metrics for report ${reportId}`);
  console.log('Data validation summary:', {
    revenue: revenueData.current ? `$${revenueData.current.toLocaleString()}` : 'null',
    cash: cashData.current ? `$${cashData.current.toLocaleString()}` : 'null',
    expenses: expensesData.current ? `$${expensesData.current.toLocaleString()}` : 'null',
    burnRate: burnRateData?.current ? `$${burnRateData.current.toLocaleString()}/month` : 'null',
    runway: burnRateData?.current && cashData.current ? 
      `${FinancialDataValidator.safeCalculateRunway(cashData.current, burnRateData.current)} months` : 'null'
  });
}

// Detect and store financial risks
async function detectAndStoreRisks(reportId: string, data: any): Promise<void> {
  const risks = [];
  
  // Validate and structure key financial data for risk assessment
  const revenueData = FinancialDataValidator.validateMetricData(data.revenue);
  const cashData = FinancialDataValidator.validateMetricData(data.cash);
  const expensesData = FinancialDataValidator.validateMetricData(data.expenses);
  
  // Normalize burn rate data shape - extractors use {monthly, currency} but we need {current, previous}
  let burnRateData = null;
  if (data.burn_rate) {
    burnRateData = FinancialDataValidator.normalizeBurnRateData(data.burn_rate);
  }
  
  // Calculate burn rate if we don't have it and have necessary data
  if (!burnRateData && (expensesData.current !== null || revenueData.current !== null)) {
    const calculatedBurnRate = FinancialDataValidator.calculateBurnRateFromAnnualData(data.revenue, data.expenses);
    if (calculatedBurnRate) {
      burnRateData = { current: calculatedBurnRate.monthly, previous: null, currency: 'USD' };
    }
  }

  // Cash Runway Risk
  if (cashData.current !== null && burnRateData?.current !== null) {
    const runway = FinancialDataValidator.safeCalculateRunway(cashData.current, burnRateData.current);
    
    if (runway !== null && runway < 12) {
      let severity: 'low' | 'medium' | 'high' | 'critical';
      let impact: string;
      let recommendation: string;
      
      if (runway < 3) {
        severity = 'critical';
        impact = 'Company may face immediate insolvency';
        recommendation = 'Emergency cost reduction and immediate fundraising required';
      } else if (runway < 6) {
        severity = 'high';
        impact = 'Company may face insolvency within 6 months';
        recommendation = 'Immediate cost reduction or fundraising required';
      } else {
        severity = 'medium';
        impact = 'Cash position requires attention to ensure sustainability';
        recommendation = 'Plan for fundraising or cost optimization within the next 6 months';
      }
      
      risks.push({
        reportId,
        title: runway < 6 ? 'Critical Cash Runway' : 'Limited Cash Runway',
        description: `Cash will run out in ${runway.toFixed(1)} months at current burn rate`,
        severity,
        category: 'liquidity',
        impact,
        recommendation
      });
    }
  } else if (cashData.current !== null && cashData.current < 100000) {
    // Low cash without burn rate data
    risks.push({
      reportId,
      title: 'Low Cash Position',
      description: `Current cash position is only $${cashData.current.toLocaleString()}`,
      severity: 'medium',
      category: 'liquidity',
      impact: 'Limited financial buffer for unexpected expenses or opportunities',
      recommendation: 'Monitor cash flow closely and consider securing additional funding'
    });
  }

  // High Burn Rate Risk
  if (burnRateData?.current !== null && revenueData.current !== null && revenueData.current > 0) {
    const monthlyRevenue = revenueData.current / 12;
    const burnToRevenueRatio = burnRateData.current / monthlyRevenue;
    
    if (isFinite(burnToRevenueRatio) && burnToRevenueRatio > 0.5) {
      let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
      let description = `Monthly burn rate is ${(burnToRevenueRatio * 100).toFixed(1)}% of monthly revenue`;
      
      if (burnToRevenueRatio > 1.2) {
        severity = 'high';
        description = `Monthly burn rate exceeds monthly revenue by ${((burnToRevenueRatio - 1) * 100).toFixed(1)}%`;
      } else if (burnToRevenueRatio > 0.8) {
        severity = 'medium';
        description = `Monthly burn rate is ${(burnToRevenueRatio * 100).toFixed(1)}% of monthly revenue`;
      }
      
      risks.push({
        reportId,
        title: 'High Burn Rate Relative to Revenue',
        description,
        severity,
        category: 'operational',
        impact: 'Unsustainable spending patterns affecting cash position and growth prospects',
        recommendation: 'Review operational expenses, optimize cost structure, and focus on revenue growth'
      });
    }
  } else if (burnRateData?.current !== null && burnRateData.current > 500000) {
    // High absolute burn rate without revenue context
    risks.push({
      reportId,
      title: 'High Monthly Burn Rate',
      description: `Monthly burn rate of $${Math.abs(burnRateData.current).toLocaleString()} is very high`,
      severity: 'medium',
      category: 'operational',
      impact: 'High operational costs may limit growth runway and require frequent fundraising',
      recommendation: 'Analyze cost structure and identify opportunities for operational efficiency'
    });
  }

  // Revenue Decline Risk
  if (revenueData.current !== null && revenueData.previous !== null) {
    const revenueChange = FinancialDataValidator.safeCalculateChange(revenueData.current, revenueData.previous);
    
    if (revenueChange !== null && revenueChange < -10) {
      risks.push({
        reportId,
        title: 'Revenue Decline',
        description: `Revenue has declined by ${Math.abs(revenueChange).toFixed(1)}% from previous period`,
        severity: revenueChange < -25 ? 'high' : 'medium',
        category: 'profitability',
        impact: 'Declining revenue threatens long-term viability and growth prospects',
        recommendation: 'Investigate causes of revenue decline and implement recovery strategies'
      });
    }
  }

  // Missing Critical Data Risk
  const missingData = [];
  if (revenueData.current === null) missingData.push('revenue');
  if (cashData.current === null) missingData.push('cash position');
  if (expensesData.current === null && !burnRateData) missingData.push('expense/burn rate information');
  
  if (missingData.length > 0) {
    risks.push({
      reportId,
      title: 'Incomplete Financial Data',
      description: `Missing critical financial information: ${missingData.join(', ')}`,
      severity: 'low',
      category: 'operational',
      impact: 'Limited ability to perform comprehensive risk assessment and financial analysis',
      recommendation: 'Ensure complete financial reporting to enable better analysis and decision-making'
    });
  }

  // Store all valid risks
  for (const risk of risks) {
    await storage.createRiskAssessment(risk);
  }
  
  console.log(`Generated ${risks.length} risk assessments for report ${reportId}`);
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

// Parse document based on file type
async function parseDocument(filePath: string, fileType: string): Promise<any> {
  const fileBuffer = await fs.readFile(filePath);
  
  switch (fileType) {
    case 'application/pdf':
      return await parsePDF(fileBuffer);
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/vnd.ms-excel':
      return await parseExcel(fileBuffer);
    case 'text/csv':
      return await parseCSV(fileBuffer);
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
}

// Parse PDF documents
async function parsePDF(buffer: Buffer): Promise<any> {
  try {
    // Dynamic import to avoid ES module issues
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    const text = data.text;
    
    // Extract financial data using regex patterns
    const financialData = extractFinancialDataFromText(text);
    
    return {
      source: 'pdf',
      rawText: text,
      ...financialData
    };
  } catch (error) {
    throw new Error(`PDF parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Parse Excel documents
async function parseExcel(buffer: Buffer): Promise<any> {
  try {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    
    // Convert to JSON for easier processing
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    // Extract financial data from structured data
    const financialData = extractFinancialDataFromSpreadsheet(jsonData);
    
    return {
      source: 'excel',
      sheets: workbook.SheetNames,
      rawData: jsonData,
      ...financialData
    };
  } catch (error) {
    throw new Error(`Excel parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Parse CSV documents
async function parseCSV(buffer: Buffer): Promise<any> {
  return new Promise((resolve, reject) => {
    const records: any[] = [];
    const text = buffer.toString('utf8');
    
    csvParse(text, {
      columns: true,
      skip_empty_lines: true
    })
    .on('data', (record) => records.push(record))
    .on('error', (error) => reject(new Error(`CSV parsing failed: ${error.message}`)))
    .on('end', () => {
      try {
        const financialData = extractFinancialDataFromCSV(records);
        resolve({
          source: 'csv',
          rawData: records,
          ...financialData
        });
      } catch (error) {
        reject(error);
      }
    });
  });
}

// Extract financial data from PDF text using patterns
function extractFinancialDataFromText(text: string): any {
  const data: any = { currency: 'USD' };
  
  // Enhanced financial statement patterns with better coverage
  const patterns = {
    revenue: [
      /(?:total\s+)?revenue[\s:]+\$?([\d,]+)/i,
      /sales[\s:]+\$?([\d,]+)/i,
      /gross\s+sales[\s:]+\$?([\d,]+)/i
    ],
    expenses: [
      /(?:total\s+)?(?:operating\s+)?expenses?[\s:]+\$?([\d,]+)/i,
      /(?:total\s+)?costs?[\s:]+\$?([\d,]+)/i,
      /operating\s+costs?[\s:]+\$?([\d,]+)/i,
      /cost\s+of\s+goods\s+sold[\s:]+\$?([\d,]+)/i,
      /cogs[\s:]+\$?([\d,]+)/i
    ],
    cash: [
      /cash[\s\w]*[\s:]+\$?([\d,]+)/i,
      /cash\s+and\s+equivalents[\s:]+\$?([\d,]+)/i,
      /liquid\s+assets[\s:]+\$?([\d,]+)/i
    ],
    burnRate: [
      /burn\s+rate[\s:]+\$?([\d,]+)/i,
      /monthly\s+burn[\s:]+\$?([\d,]+)/i,
      /cash\s+burn[\s:]+\$?([\d,]+)/i,
      /net\s+cash\s+used[\s:]+\$?([\d,]+)/i
    ],
    netIncome: [
      /net\s+income[\s:]+\$?([\d,]+)/i,
      /net\s+profit[\s:]+\$?([\d,]+)/i,
      /net\s+earnings[\s:]+\$?([\d,]+)/i
    ]
  };
  
  // Extract current period values
  for (const [key, patternList] of Object.entries(patterns)) {
    for (const pattern of patternList) {
      const match = text.match(pattern);
      if (match) {
        const value = parseFloat(match[1].replace(/,/g, ''));
        if (!isNaN(value)) {
          data[key] = { current: value, currency: 'USD' };
          break; // Use first match found
        }
      }
    }
  }
  
  // Try to extract multi-period comparative data
  const currentYear = new Date().getFullYear();
  const yearPattern = /(\d{4})/g;
  const years = [...new Set(text.match(yearPattern) || [])].map(y => parseInt(y)).filter(y => y >= currentYear - 5 && y <= currentYear);
  
  if (years.length >= 2) {
    years.sort((a, b) => b - a); // Sort descending (most recent first)
    data.reportingPeriods = years.slice(0, 2);
    
    // Try to extract previous period data for key metrics
    const previousYearPatterns = {
      revenue: new RegExp(`(?:${years[1]}).*?revenue[\\s:]+\\$?([\\d,]+)`, 'i'),
      expenses: new RegExp(`(?:${years[1]}).*?(?:expenses?|costs?)[\\s:]+\\$?([\\d,]+)`, 'i'),
      cash: new RegExp(`(?:${years[1]}).*?cash[\\s:]+\\$?([\\d,]+)`, 'i')
    };
    
    for (const [key, pattern] of Object.entries(previousYearPatterns)) {
      const match = text.match(pattern);
      if (match && data[key]) {
        const previousValue = parseFloat(match[1].replace(/,/g, ''));
        if (!isNaN(previousValue)) {
          data[key].previous = previousValue;
        }
      }
    }
  }
  
  // Extract quarterly or monthly data if present
  const monthlyRevenueMatch = text.match(/monthly\s+revenue[\s:]+\$?([\d,]+)/i);
  if (monthlyRevenueMatch && !data.revenue) {
    const monthlyRevenue = parseFloat(monthlyRevenueMatch[1].replace(/,/g, ''));
    if (!isNaN(monthlyRevenue)) {
      data.revenue = { current: monthlyRevenue * 12, currency: 'USD' }; // Annualize
    }
  }
  
  // If we found burn rate, ensure it's properly structured
  if (data.burnRate) {
    data.burn_rate = { monthly: data.burnRate.current, currency: 'USD' };
    delete data.burnRate; // Clean up
  }
  
  // If we have expenses but no burn rate, and we have revenue, calculate net burn
  if (data.expenses && !data.burn_rate && data.revenue) {
    const monthlyExpenses = data.expenses.current / 12;
    const monthlyRevenue = data.revenue.current / 12;
    if (monthlyExpenses > monthlyRevenue) {
      data.burn_rate = { monthly: monthlyExpenses - monthlyRevenue, currency: 'USD' };
    }
  }
  
  return data;
}

// Extract financial data from Excel/spreadsheet
function extractFinancialDataFromSpreadsheet(jsonData: any[]): any {
  const data: any = { currency: 'USD' };
  const currentYear = new Date().getFullYear();
  
  // First, identify column structure - look for year headers
  let yearColumns: { [key: number]: number } = {}; // column index -> year
  let dataStartRow = 0;
  
  // Check first few rows for year headers
  for (let i = 0; i < Math.min(5, jsonData.length); i++) {
    const row = jsonData[i];
    if (!Array.isArray(row)) continue;
    
    for (let j = 1; j < row.length; j++) {
      const cellValue = String(row[j] || '').trim();
      const yearMatch = cellValue.match(/(\d{4})/);
      if (yearMatch) {
        const year = parseInt(yearMatch[1]);
        if (year >= currentYear - 5 && year <= currentYear) {
          yearColumns[j] = year;
          dataStartRow = Math.max(dataStartRow, i + 1);
        }
      }
    }
  }
  
  // Financial data extraction patterns
  const patterns = {
    revenue: ['revenue', 'sales', 'total revenue', 'gross sales'],
    expenses: ['expenses', 'costs', 'total expenses', 'operating expenses', 'total costs', 'cost of goods sold', 'cogs'],
    cash: ['cash', 'cash and equivalents', 'liquid assets', 'cash position'],
    burnRate: ['burn rate', 'monthly burn', 'cash burn', 'net cash used', 'cash outflow'],
    netIncome: ['net income', 'net profit', 'net earnings', 'profit', 'earnings']
  };
  
  // Process data rows
  for (let i = dataStartRow; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!Array.isArray(row) || row.length < 2) continue;
    
    const label = String(row[0] || '').toLowerCase().trim();
    if (!label) continue;
    
    // Match label to financial categories
    for (const [category, labelPatterns] of Object.entries(patterns)) {
      const matchesPattern = labelPatterns.some(pattern => 
        label.includes(pattern) || 
        (pattern === 'cogs' && (label === 'cogs' || label === 'cost of goods sold'))
      );
      
      if (!matchesPattern) continue;
      
      // Skip if we already have this category (use first match)
      if (data[category]) continue;
      
      // Extract values from columns
      const currentValue = parseNumber(row[1]); // Assume first data column is most recent
      if (currentValue !== null) {
        data[category] = { current: currentValue, currency: 'USD' };
        
        // Look for previous period data in other columns
        if (Object.keys(yearColumns).length > 1) {
          const sortedYears = Object.entries(yearColumns)
            .map(([col, year]) => ({ col: parseInt(col), year }))
            .sort((a, b) => b.year - a.year);
          
          if (sortedYears.length >= 2) {
            const prevColumnIndex = sortedYears[1].col;
            const previousValue = parseNumber(row[prevColumnIndex]);
            if (previousValue !== null) {
              data[category].previous = previousValue;
            }
          }
        }
      }
      break; // Found match, no need to check other patterns
    }
  }
  
  // Handle special case mappings and calculations
  if (data.totalRevenue && !data.revenue) {
    data.revenue = data.totalRevenue;
    delete data.totalRevenue;
  }
  
  // Convert burn rate to proper structure
  if (data.burnRate) {
    data.burn_rate = { monthly: data.burnRate.current, currency: 'USD' };
    if (data.burnRate.previous) {
      data.burn_rate.previous = data.burnRate.previous;
    }
    delete data.burnRate;
  }
  
  // Calculate burn rate if we have expenses and revenue
  if (!data.burn_rate && data.expenses && data.revenue) {
    const monthlyExpenses = data.expenses.current / 12;
    const monthlyRevenue = data.revenue.current / 12;
    if (monthlyExpenses > monthlyRevenue) {
      data.burn_rate = { 
        monthly: monthlyExpenses - monthlyRevenue, 
        currency: 'USD' 
      };
      
      // Calculate previous burn rate if we have previous period data
      if (data.expenses.previous && data.revenue.previous) {
        const prevMonthlyExpenses = data.expenses.previous / 12;
        const prevMonthlyRevenue = data.revenue.previous / 12;
        if (prevMonthlyExpenses > prevMonthlyRevenue) {
          data.burn_rate.previous = prevMonthlyExpenses - prevMonthlyRevenue;
        }
      }
    }
  } else if (!data.burn_rate && data.expenses && !data.revenue) {
    // Use gross burn (expenses only) if no revenue data
    data.burn_rate = { 
      monthly: data.expenses.current / 12, 
      currency: 'USD' 
    };
    if (data.expenses.previous) {
      data.burn_rate.previous = data.expenses.previous / 12;
    }
  }
  
  // Store reporting periods if we found year data
  if (Object.keys(yearColumns).length > 0) {
    const years = Object.values(yearColumns).sort((a, b) => b - a);
    data.reportingPeriods = years.slice(0, 2);
  }
  
  return data;
}

// Extract financial data from CSV records
function extractFinancialDataFromCSV(records: any[]): any {
  console.log('extractFinancialDataFromCSV called with', records.length, 'records');
  console.log('First record structure:', JSON.stringify(records[0], null, 2));
  
  const data: any = { currency: 'USD' };
  const currentYear = new Date().getFullYear();
  
  if (records.length === 0) return data;
  
  const headers = Object.keys(records[0]).map(h => h.toLowerCase().trim());
  
  // Identify year columns for multi-period analysis
  const yearColumns: { [key: string]: number } = {};
  for (const header of headers) {
    const yearMatch = header.match(/(\d{4})/);
    if (yearMatch) {
      const year = parseInt(yearMatch[1]);
      if (year >= currentYear - 5 && year <= currentYear) {
        yearColumns[header] = year;
      }
    }
  }
  
  // Financial data patterns to look for
  const patterns = {
    revenue: ['revenue', 'sales', 'total revenue', 'gross sales', 'total sales'],
    expenses: ['expenses', 'costs', 'total expenses', 'operating expenses', 'total costs', 'cost of goods sold', 'cogs', 'operating costs'],
    cash: ['cash', 'cash and equivalents', 'liquid assets', 'cash position', 'current cash'],
    burnRate: ['burn rate', 'monthly burn', 'cash burn', 'net cash used', 'cash outflow', 'burn'],
    netIncome: ['net income', 'net profit', 'net earnings', 'profit', 'earnings', 'net']
  };
  
  // Process each record to find financial data
  for (const record of records) {
    const recordKeys = Object.keys(record);
    
    // Look for a column that might contain metric labels (common names: Metric, Item, Category, etc.)
    let labelValue = '';
    const labelKeys = ['metric', 'item', 'category', 'description', 'account', 'line item'];
    
    // First try to find a dedicated label column
    for (const labelKey of labelKeys) {
      for (const key of recordKeys) {
        if (key.toLowerCase().trim() === labelKey) {
          labelValue = String(record[key] || '').toLowerCase().trim();
          break;
        }
      }
      if (labelValue) break;
    }
    
    // If no dedicated label column found, try the first non-year column
    if (!labelValue) {
      for (const key of recordKeys) {
        const keyLower = key.toLowerCase().trim();
        // Skip year columns and empty values
        if (!yearColumns[key] && record[key] && !keyLower.match(/^\d{4}$/)) {
          labelValue = String(record[key] || '').toLowerCase().trim();
          break;
        }
      }
    }
    
    // If still no label found, try the first column
    if (!labelValue && recordKeys.length > 0) {
      labelValue = String(record[recordKeys[0]] || '').toLowerCase().trim();
    }
    
    if (!labelValue) continue;
    
    console.log(`CSV processing record with label: "${labelValue}"`);
    
    // Check if this row matches any financial pattern
    for (const [category, labelPatterns] of Object.entries(patterns)) {
      const matchesPattern = labelPatterns.some(pattern => 
        labelValue.includes(pattern) || 
        labelValue === pattern ||
        (pattern === 'cogs' && (labelValue === 'cogs' || labelValue.includes('cost of goods sold')))
      );
      
      if (!matchesPattern) continue;
      if (data[category]) continue; // Use first match
      
      console.log(`CSV extraction: Matched ${category} for label "${labelValue}"`);
      
      // Extract current value (look for most recent year or first numeric column)
      let currentValue: number | null = null;
      let previousValue: number | null = null;
      
      if (Object.keys(yearColumns).length > 0) {
        // Multi-year data - find current and previous year values
        const sortedYearHeaders = Object.entries(yearColumns)
          .sort(([,a], [,b]) => b - a)
          .map(([header]) => header);
        
        if (sortedYearHeaders.length >= 1) {
          currentValue = parseNumber(record[sortedYearHeaders[0]]);
        }
        if (sortedYearHeaders.length >= 2) {
          previousValue = parseNumber(record[sortedYearHeaders[1]]);
        }
      } else {
        // Look for numeric values in any column (skip label columns)
        for (const key of recordKeys) {
          if (key.toLowerCase().trim() === 'metric' || key.toLowerCase().trim() === 'item') continue;
          const value = parseNumber(record[key]);
          if (value !== null) {
            currentValue = value;
            break;
          }
        }
      }
      
      if (currentValue !== null) {
        data[category] = { current: currentValue, currency: 'USD' };
        if (previousValue !== null) {
          data[category].previous = previousValue;
        }
        console.log(`CSV extraction: Found ${category} - current: ${currentValue}, previous: ${previousValue}`);
      }
      break;
    }
  }
  
  // Also try column-based extraction (headers might contain financial terms)
  if (Object.keys(data).length <= 1) { // Only currency so far
    for (const record of records) {
      for (const [header, value] of Object.entries(record)) {
        const lowerHeader = header.toLowerCase().trim();
        const numValue = parseNumber(value);
        
        if (numValue === null) continue;
        
        // Match header patterns to financial categories
        for (const [category, labelPatterns] of Object.entries(patterns)) {
          if (data[category]) continue; // Already found
          
          const matchesPattern = labelPatterns.some(pattern => 
            lowerHeader.includes(pattern) || lowerHeader === pattern
          );
          
          if (matchesPattern) {
            data[category] = { current: numValue, currency: 'USD' };
            break;
          }
        }
      }
    }
  }
  
  // Handle special mappings and calculations
  if (data.burnRate) {
    data.burn_rate = { monthly: data.burnRate.current, currency: 'USD' };
    if (data.burnRate.previous) {
      data.burn_rate.previous = data.burnRate.previous;
    }
    delete data.burnRate;
  }
  
  // Calculate burn rate if we have expenses and revenue
  if (!data.burn_rate && data.expenses && data.revenue) {
    const monthlyExpenses = data.expenses.current / 12;
    const monthlyRevenue = data.revenue.current / 12;
    if (monthlyExpenses > monthlyRevenue) {
      data.burn_rate = { 
        monthly: monthlyExpenses - monthlyRevenue, 
        currency: 'USD' 
      };
      
      if (data.expenses.previous && data.revenue.previous) {
        const prevMonthlyExpenses = data.expenses.previous / 12;
        const prevMonthlyRevenue = data.revenue.previous / 12;
        if (prevMonthlyExpenses > prevMonthlyRevenue) {
          data.burn_rate.previous = prevMonthlyExpenses - prevMonthlyRevenue;
        }
      }
    }
  } else if (!data.burn_rate && data.expenses && !data.revenue) {
    // Use gross burn if no revenue
    data.burn_rate = { 
      monthly: data.expenses.current / 12, 
      currency: 'USD' 
    };
    if (data.expenses.previous) {
      data.burn_rate.previous = data.expenses.previous / 12;
    }
  }
  
  // Store reporting periods if we found year data
  if (Object.keys(yearColumns).length > 0) {
    const years = Object.values(yearColumns).sort((a, b) => b - a);
    data.reportingPeriods = years.slice(0, 2);
  }
  
  return data;
}

// Financial Data Validation Functions
const FinancialDataValidator = {
  // Validate a financial value and ensure it's a valid positive number
  validateFinancialValue: (value: any, allowNegative = false): number | null => {
    if (value === null || value === undefined) return null;
    
    const num = typeof value === 'number' ? value : parseNumber(value);
    if (num === null || isNaN(num) || !isFinite(num)) return null;
    if (!allowNegative && num < 0) return null;
    
    return num;
  },
  
  // Validate and structure a financial metric with current and previous values
  validateMetricData: (data: any): { current: number | null, previous: number | null, currency: string } => {
    const result = {
      current: null as number | null,
      previous: null as number | null,
      currency: data?.currency || 'USD'
    };
    
    if (data?.current !== undefined) {
      result.current = FinancialDataValidator.validateFinancialValue(data.current, true);
    }
    if (data?.previous !== undefined) {
      result.previous = FinancialDataValidator.validateFinancialValue(data.previous, true);
    }
    
    return result;
  },
  
  // Safe calculation of percentage change
  safeCalculateChange: (current: number | null, previous: number | null): number | null => {
    if (current === null || previous === null || previous === 0) return null;
    if (!isFinite(current) || !isFinite(previous)) return null;
    
    const change = ((current - previous) / previous) * 100;
    return isFinite(change) ? Math.round(change * 100) / 100 : null; // Round to 2 decimal places
  },
  
  // Calculate burn rate from revenue and expenses if available
  calculateBurnRate: (revenue: any, expenses: any): { monthly: number | null } | null => {
    const revenueData = FinancialDataValidator.validateMetricData(revenue);
    const expensesData = FinancialDataValidator.validateMetricData(expenses);
    
    if (expensesData.current === null) return null;
    
    // If we have revenue, calculate net burn (expenses - revenue)
    // Otherwise, use gross burn (just expenses)
    let monthlyBurn = expensesData.current;
    if (revenueData.current !== null) {
      monthlyBurn = expensesData.current - revenueData.current;
    }
    
    // Ensure burn rate is positive (company is losing money)
    if (monthlyBurn <= 0) return null;
    
    return { monthly: monthlyBurn };
  },
  
  // Validate cash runway calculation
  safeCalculateRunway: (cash: number | null, burnRate: number | null): number | null => {
    if (cash === null || burnRate === null || burnRate <= 0) return null;
    if (!isFinite(cash) || !isFinite(burnRate)) return null;
    
    const runway = cash / burnRate;
    return isFinite(runway) && runway > 0 ? Math.round(runway * 10) / 10 : null; // Round to 1 decimal place
  },
  
  // Calculate burn rate from annual revenue/expense data (with proper unit conversion)
  calculateBurnRateFromAnnualData: (revenue: any, expenses: any): { monthly: number | null } | null => {
    const revenueData = FinancialDataValidator.validateMetricData(revenue);
    const expensesData = FinancialDataValidator.validateMetricData(expenses);
    
    if (expensesData.current === null) return null;
    
    // Convert annual figures to monthly
    const monthlyExpenses = expensesData.current / 12;
    let monthlyBurn = monthlyExpenses;
    
    // If we have revenue, calculate net burn (monthly expenses - monthly revenue)
    if (revenueData.current !== null) {
      const monthlyRevenue = revenueData.current / 12;
      monthlyBurn = monthlyExpenses - monthlyRevenue;
    }
    
    // Ensure burn rate is positive (company is losing money)
    if (monthlyBurn <= 0) return null;
    
    return { monthly: monthlyBurn };
  },
  
  // Normalize burn rate data from extractor format {monthly, currency} to validator format {current, previous, currency}
  normalizeBurnRateData: (burnRateData: any): { current: number | null, previous: number | null, currency: string } => {
    const result = {
      current: null as number | null,
      previous: null as number | null,
      currency: burnRateData?.currency || 'USD'
    };
    
    // Handle extractor format {monthly, currency}
    if (burnRateData?.monthly !== undefined) {
      result.current = FinancialDataValidator.validateFinancialValue(burnRateData.monthly, false);
    }
    
    // Handle previous period data
    if (burnRateData?.previous !== undefined) {
      result.previous = FinancialDataValidator.validateFinancialValue(burnRateData.previous, false);
    }
    
    // Handle standard format {current, previous, currency} as fallback
    if (burnRateData?.current !== undefined) {
      result.current = FinancialDataValidator.validateFinancialValue(burnRateData.current, false);
    }
    if (burnRateData?.previous !== undefined && burnRateData?.monthly === undefined) {
      result.previous = FinancialDataValidator.validateFinancialValue(burnRateData.previous, false);
    }
    
    return result;
  }
};

// Helper function to parse numbers from various formats
function parseNumber(value: any): number | null {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return null;
  
  // Remove common formatting
  const cleaned = value.replace(/[$,\s]/g, '');
  const num = parseFloat(cleaned);
  
  return isNaN(num) ? null : num;
}
