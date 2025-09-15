import { RiskAlert } from '../risk-alert'

export default function RiskAlertExample() {
  const mockRisks = [
    {
      id: "risk-1",
      title: "High Customer Concentration",
      description: "Top 3 customers account for 70% of revenue, creating dependency risk.",
      severity: "high" as const,
      category: "operational" as const,
      impact: "Loss of major customer could reduce revenue by 40%",
      recommendation: "Diversify customer base through targeted acquisition campaigns"
    },
    {
      id: "risk-2",
      title: "Increasing Debt-to-Equity Ratio", 
      description: "Debt levels have risen 35% while equity remained flat.",
      severity: "medium" as const,
      category: "debt" as const,
      impact: "Higher interest payments reducing cash flow",
      recommendation: "Consider equity financing or debt restructuring"
    }
  ]

  const handleViewDetails = (riskId: string) => {
    console.log('Viewing risk:', riskId)
  }

  return (
    <div className="p-6 max-w-4xl">
      <RiskAlert risks={mockRisks} onViewDetails={handleViewDetails} />
    </div>
  )
}