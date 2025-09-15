import { FinancialMetricCard } from '../financial-metric-card'

export default function FinancialMetricCardExample() {
  const mockMetrics = [
    {
      title: "Revenue Growth",
      value: "$2.4M",
      change: 23.5,
      trend: "up" as const,
      status: "good" as const,
      description: "Quarterly revenue"
    },
    {
      title: "Burn Rate",
      value: "$180K",
      change: -12.3,
      trend: "down" as const,
      status: "good" as const,
      description: "Monthly cash burn"
    },
    {
      title: "Cash Runway",
      value: "18 months",
      change: 2.8,
      trend: "up" as const,
      status: "warning" as const,
      description: "Based on current burn"
    }
  ]

  return (
    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
      {mockMetrics.map((metric, index) => (
        <FinancialMetricCard key={index} metric={metric} />
      ))}
    </div>
  )
}