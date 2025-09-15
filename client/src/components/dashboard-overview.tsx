import { FinancialMetricCard, type FinancialMetric } from "@/components/financial-metric-card"
import { RiskAlert, type RiskItem } from "@/components/risk-alert"
import { FinancialChart, type ChartDataPoint } from "@/components/financial-chart"
import { ExportButton, type ExportFormat } from "@/components/export-button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, DollarSign, AlertTriangle, CheckCircle } from "lucide-react"

// todo: remove mock functionality - these would come from real analysis
const mockMetrics: FinancialMetric[] = [
  {
    title: "Revenue Growth",
    value: "$2.4M",
    change: 23.5,
    trend: "up",
    status: "good",
    description: "Quarterly revenue"
  },
  {
    title: "Burn Rate",
    value: "$180K",
    change: -12.3,
    trend: "down",
    status: "good",
    description: "Monthly cash burn"
  },
  {
    title: "Cash Runway",
    value: "18 months",
    change: 2.8,
    trend: "up",
    status: "warning",
    description: "Based on current burn"
  },
  {
    title: "Gross Margin",
    value: "68%",
    change: 5.2,
    trend: "up",
    status: "good",
    description: "Profit margin improvement"
  }
]

const mockRisks: RiskItem[] = [
  {
    id: "risk-1",
    title: "High Customer Concentration",
    description: "Top 3 customers account for 70% of revenue, creating dependency risk.",
    severity: "high",
    category: "operational",
    impact: "Loss of major customer could reduce revenue by 40%",
    recommendation: "Diversify customer base through targeted acquisition campaigns"
  },
  {
    id: "risk-2",
    title: "Increasing Debt-to-Equity Ratio",
    description: "Debt levels have risen 35% while equity remained flat.",
    severity: "medium",
    category: "debt",
    impact: "Higher interest payments reducing cash flow",
    recommendation: "Consider equity financing or debt restructuring"
  },
  {
    id: "risk-3",
    title: "Declining Working Capital",
    description: "Current ratio has dropped below industry average.",
    severity: "medium",
    category: "liquidity",
    impact: "Potential short-term liquidity constraints",
    recommendation: "Optimize accounts receivable collection processes"
  }
]

const mockRevenueData: ChartDataPoint[] = [
  { period: "Q1 2023", value: 1200000 },
  { period: "Q2 2023", value: 1580000 },
  { period: "Q3 2023", value: 1750000 },
  { period: "Q4 2023", value: 2100000 },
  { period: "Q1 2024", value: 2400000 }
]

const mockCashFlowData: ChartDataPoint[] = [
  { period: "Jan", value: 150000 },
  { period: "Feb", value: 180000 },
  { period: "Mar", value: 220000 },
  { period: "Apr", value: 190000 },
  { period: "May", value: 170000 },
  { period: "Jun", value: 140000 }
]

interface DashboardOverviewProps {
  onExport?: (format: ExportFormat) => void
  onViewRiskDetails?: (riskId: string) => void
}

export function DashboardOverview({ onExport, onViewRiskDetails }: DashboardOverviewProps) {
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Financial Dashboard</h1>
          <p className="text-muted-foreground">Comprehensive analysis of your financial health</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="default" className="gap-1">
            <CheckCircle className="h-3 w-3" />
            Analysis Complete
          </Badge>
          <ExportButton onExport={onExport} />
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {mockMetrics.map((metric, index) => (
          <FinancialMetricCard key={index} metric={metric} />
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <FinancialChart
          title="Revenue Trend"
          subtitle="Quarterly revenue performance"
          data={mockRevenueData}
          type="line"
          trend="up"
          valueFormatter={formatCurrency}
        />
        <FinancialChart
          title="Cash Flow"
          subtitle="Monthly cash position"
          data={mockCashFlowData}
          type="bar"
          trend="neutral"
          valueFormatter={formatCurrency}
        />
      </div>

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
                  <div className="text-2xl font-bold text-chart-1">78/100</div>
                  <Badge variant="default">Good</Badge>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Liquidity</span>
                  <span className="font-medium">85/100</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-chart-1 h-2 rounded-full" style={{ width: '85%' }}></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Profitability</span>
                  <span className="font-medium">72/100</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-chart-3 h-2 rounded-full" style={{ width: '72%' }}></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Debt Management</span>
                  <span className="font-medium">65/100</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-destructive h-2 rounded-full" style={{ width: '65%' }}></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start" variant="outline">
              <TrendingUp className="h-4 w-4 mr-2" />
              View Detailed Analysis
            </Button>
            <Button className="w-full justify-start" variant="outline">
              <AlertTriangle className="h-4 w-4 mr-2" />
              Risk Assessment
            </Button>
            <Button className="w-full justify-start" variant="outline">
              <DollarSign className="h-4 w-4 mr-2" />
              Cash Flow Forecast
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Risk Alerts */}
      <RiskAlert 
        risks={mockRisks} 
        onViewDetails={handleViewRisk}
      />
    </div>
  )
}