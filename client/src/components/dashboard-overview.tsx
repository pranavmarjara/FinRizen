import { FinancialMetricCard, type FinancialMetric } from "@/components/financial-metric-card"
import { RiskAlert, type RiskItem } from "@/components/risk-alert"
import { FinancialChart, type ChartDataPoint } from "@/components/financial-chart"
import { ExportButton, type ExportFormat } from "@/components/export-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TrendingUp, DollarSign, AlertTriangle, CheckCircle, Upload } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import type { AnalysisResult } from "@shared/schema"

interface DashboardOverviewProps {
  onExport?: (format: ExportFormat) => void
  onViewRiskDetails?: (riskId: string) => void
}

export function DashboardOverview({ onExport, onViewRiskDetails }: DashboardOverviewProps) {
  // Fetch latest analysis data
  const { data: analysisData, isLoading, error } = useQuery<AnalysisResult>({
    queryKey: ['/api/analysis/latest'],
    retry: false,
    refetchInterval: 30000, // Refetch every 30 seconds to check for processing updates
  })

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value)
  }

  const handleViewRisk = (riskId: string) => {
    console.log('Viewing risk details:', riskId)
    onViewRiskDetails?.(riskId)
  }

  // Transform backend metrics to frontend format
  const transformMetrics = (metrics: any[]): FinancialMetric[] => {
    if (!metrics || metrics.length === 0) return []

    return metrics.map(metric => {
      let displayValue = ""
      
      // Format value based on metric type
      if (metric.stringValue) {
        displayValue = metric.stringValue
      } else if (metric.value !== null) {
        switch (metric.metricType) {
          case 'revenue_growth':
          case 'expense_ratio':
            displayValue = `${metric.value.toFixed(1)}%`
            break
          case 'burn_rate':
          case 'revenue':
          case 'cash':
            displayValue = formatCurrency(metric.value)
            break
          case 'cash_runway':
            displayValue = `${metric.value.toFixed(1)} months`
            break
          default:
            displayValue = metric.value.toString()
        }
      } else {
        displayValue = "N/A"
      }

      return {
        title: metric.metricType.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
        value: displayValue,
        change: metric.change || undefined,
        trend: metric.trend || 'neutral',
        status: metric.status || 'good',
        description: metric.description || ""
      }
    })
  }

  // Transform backend risks to frontend format
  const transformRisks = (risks: any[]): RiskItem[] => {
    if (!risks || risks.length === 0) return []

    return risks.map(risk => ({
      id: risk.id,
      title: risk.title,
      description: risk.description,
      severity: risk.severity,
      category: risk.category,
      impact: risk.impact,
      recommendation: risk.recommendation
    }))
  }

  // Check if we have sufficient data for meaningful charts
  const hasHistoricalData = (metrics: any[]): boolean => {
    // Since we don't currently track historical data, return false
    // In a real implementation, you'd check if there are multiple time periods
    return false
  }
  
  // Extract current values for single-point visualization if needed
  const getCurrentValues = (metrics: any[]) => {
    const currentRevenue = metrics.find(m => m.metricType === 'current_revenue')?.value || 0
    const currentCash = metrics.find(m => m.metricType === 'current_cash')?.value || 0
    const burnRate = metrics.find(m => m.metricType === 'burn_rate')?.value || 0
    
    return { currentRevenue, currentCash, burnRate }
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-16 mb-1" />
              <Skeleton className="h-3 w-20" />
            </Card>
          ))}
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <Skeleton className="h-64 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-64 w-full" />
          </Card>
        </div>
      </div>
    )
  }

  // Show error or no data state
  if (error || !analysisData) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Financial Dashboard</h1>
            <p className="text-muted-foreground">Comprehensive analysis of your financial health</p>
          </div>
          <ExportButton onExport={onExport} />
        </div>

        <Card className="p-8 text-center">
          <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No Financial Analysis Available</h3>
          <p className="text-muted-foreground mb-4">
            Upload financial documents to start generating insights and analysis.
          </p>
          <Button>
            Upload Financial Reports
          </Button>
        </Card>
      </div>
    )
  }

  // Transform data for display
  const displayMetrics = transformMetrics(analysisData.metrics)
  const displayRisks = transformRisks(analysisData.risks)
  const hasChartData = hasHistoricalData(analysisData.metrics)
  const currentValues = getCurrentValues(analysisData.metrics)

  // Get analysis session data
  const session = analysisData.session
  const hasData = displayMetrics.length > 0 || displayRisks.length > 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Financial Dashboard</h1>
          <p className="text-muted-foreground">
            Analysis based on {analysisData.reports.length} report{analysisData.reports.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="default" className="gap-1">
            <CheckCircle className="h-3 w-3" />
            Analysis Complete
          </Badge>
          <ExportButton onExport={onExport} />
        </div>
      </div>

      {!hasData ? (
        <Card className="p-8 text-center">
          <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">Limited Analysis Data</h3>
          <p className="text-muted-foreground mb-4">
            We found some uploaded reports but couldn't extract sufficient financial data for comprehensive analysis.
            Please ensure your reports contain clear financial statements.
          </p>
        </Card>
      ) : (
        <>
          {/* Key Metrics */}
          {displayMetrics.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {displayMetrics.map((metric, index) => (
                <FinancialMetricCard key={index} metric={metric} />
              ))}
            </div>
          )}

          {/* Charts Section - Show message when no historical data */}
          {hasChartData ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Charts would go here when historical data is available */}
            </div>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Financial Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Historical Data Not Available</h3>
                  <p className="text-muted-foreground mb-4">
                    Upload multiple reports over time to see trend analysis and charts.
                  </p>
                  {currentValues.currentRevenue > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Current Revenue</p>
                        <p className="text-lg font-semibold">{formatCurrency(currentValues.currentRevenue)}</p>
                      </div>
                      {currentValues.currentCash > 0 && (
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">Cash Position</p>
                          <p className="text-lg font-semibold">{formatCurrency(currentValues.currentCash)}</p>
                        </div>
                      )}
                      {currentValues.burnRate > 0 && (
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground">Monthly Burn</p>
                          <p className="text-lg font-semibold">{formatCurrency(Math.abs(currentValues.burnRate))}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Financial Health Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Financial Health Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Overall Score</span>
                    <div className="flex items-center gap-2">
                      <div className="text-2xl font-bold text-chart-1">
                        {session.overallScore || 'N/A'}/100
                      </div>
                      <Badge variant={
                        (session.overallScore || 0) >= 80 ? "default" : 
                        (session.overallScore || 0) >= 60 ? "secondary" : "destructive"
                      }>
                        {(session.overallScore || 0) >= 80 ? "Excellent" : 
                         (session.overallScore || 0) >= 60 ? "Good" : "Needs Attention"}
                      </Badge>
                    </div>
                  </div>
                  
                  {session.liquidityScore && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Liquidity</span>
                        <span className="font-medium">{session.liquidityScore}/100</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className="bg-chart-1 h-2 rounded-full" 
                          style={{ width: `${session.liquidityScore}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                  
                  {session.profitabilityScore && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Profitability</span>
                        <span className="font-medium">{session.profitabilityScore}/100</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className="bg-chart-3 h-2 rounded-full" 
                          style={{ width: `${session.profitabilityScore}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                  
                  {session.debtScore && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Debt Management</span>
                        <span className="font-medium">{session.debtScore}/100</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            session.debtScore >= 70 ? 'bg-chart-1' : 
                            session.debtScore >= 50 ? 'bg-chart-3' : 'bg-destructive'
                          }`}
                          style={{ width: `${session.debtScore}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {session.summary && (
                    <div className="mt-4 p-3 bg-muted rounded-lg">
                      <p className="text-sm">{session.summary}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {session.recommendations && session.recommendations.length > 0 ? (
                  session.recommendations.map((rec, index) => (
                    <div key={index} className="p-3 bg-muted rounded-lg text-sm">
                      {rec}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No specific recommendations available based on current analysis.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Risk Assessment */}
          {displayRisks.length > 0 && (
            <RiskAlert risks={displayRisks} onViewDetails={handleViewRisk} />
          )}
        </>
      )}
    </div>
  )
}