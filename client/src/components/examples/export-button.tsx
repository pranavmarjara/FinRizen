import { ExportButton } from '../export-button'
import { TooltipProvider } from '@/components/ui/tooltip'

export default function ExportButtonExample() {
  const handleExport = (format: string) => {
    console.log('Exporting as:', format)
  }

  return (
    <TooltipProvider>
      <div className="p-6">
        <ExportButton onExport={handleExport} />
      </div>
    </TooltipProvider>
  )
}