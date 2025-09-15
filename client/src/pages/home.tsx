import { DashboardOverview } from "@/components/dashboard-overview"
import { type ExportFormat } from "@/components/export-button"

export default function Home() {
  const handleExport = (format: ExportFormat) => {
    console.log('Exporting as:', format)
    // todo: remove mock functionality - implement real export
  }

  const handleViewRiskDetails = (riskId: string) => {
    console.log('Viewing risk details for:', riskId)
    // todo: remove mock functionality - implement real risk details
  }

  return (
    <DashboardOverview 
      onExport={handleExport} 
      onViewRiskDetails={handleViewRiskDetails}
    />
  )
}