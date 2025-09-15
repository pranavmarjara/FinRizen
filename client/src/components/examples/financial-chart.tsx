import { FinancialChart } from '../financial-chart'

export default function FinancialChartExample() {
  const revenueData = [
    { period: "Q1 2023", value: 1200000 },
    { period: "Q2 2023", value: 1580000 },
    { period: "Q3 2023", value: 1750000 },
    { period: "Q4 2023", value: 2100000 },
    { period: "Q1 2024", value: 2400000 }
  ]

  const cashFlowData = [
    { period: "Jan", value: 150000 },
    { period: "Feb", value: 180000 },
    { period: "Mar", value: 220000 },
    { period: "Apr", value: 190000 },
    { period: "May", value: 170000 },
    { period: "Jun", value: 140000 }
  ]

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value)
  }

  return (
    <div className="p-6 space-y-6">
      <FinancialChart
        title="Revenue Trend"
        subtitle="Quarterly revenue performance"
        data={revenueData}
        type="line"
        trend="up"
        valueFormatter={formatCurrency}
      />
      <FinancialChart
        title="Cash Flow"
        subtitle="Monthly cash position"
        data={cashFlowData}
        type="bar"
        trend="neutral"
        valueFormatter={formatCurrency}
      />
    </div>
  )
}