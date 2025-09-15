import { DashboardOverview } from '../dashboard-overview'
import { TooltipProvider } from '@/components/ui/tooltip'

export default function DashboardOverviewExample() {
  const handleExport = (format: string) => {
    console.log('Exporting dashboard as:', format)
  }

  const handleViewRiskDetails = (riskId: string) => {
    console.log('Viewing risk details for:', riskId)
  }

  return (
    <TooltipProvider>
      <div className="p-6">
        <DashboardOverview 
          onExport={handleExport} 
          onViewRiskDetails={handleViewRiskDetails}
        />
      </div>
    </TooltipProvider>
  )
}