import { useState } from "react"
import { Download, FileText, Table, Image } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"

export type ExportFormat = 'pdf' | 'excel' | 'csv' | 'png'

interface ExportButtonProps {
  onExport?: (format: ExportFormat) => void
  disabled?: boolean
  data?: any
  filename?: string
}

const exportOptions = [
  {
    format: 'pdf' as ExportFormat,
    label: 'PDF Report',
    description: 'Complete analysis report',
    icon: FileText
  },
  {
    format: 'excel' as ExportFormat,
    label: 'Excel Spreadsheet',
    description: 'Data tables and calculations',
    icon: Table
  },
  {
    format: 'csv' as ExportFormat,
    label: 'CSV Data',
    description: 'Raw financial metrics',
    icon: Table
  },
  {
    format: 'png' as ExportFormat,
    label: 'Charts & Graphs',
    description: 'Visual summaries as images',
    icon: Image
  }
]

export function ExportButton({ onExport, disabled, data, filename = 'financial-analysis' }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false)
  const { toast } = useToast()

  const handleExport = async (format: ExportFormat) => {
    setIsExporting(true)
    
    try {
      // todo: remove mock functionality - simulate export process
      console.log('Exporting:', { format, data, filename })
      
      if (onExport) {
        onExport(format)
      } else {
        // Mock export functionality
        await new Promise(resolve => setTimeout(resolve, 1500))
        
        toast({
          title: "Export Successful",
          description: `${exportOptions.find(opt => opt.format === format)?.label} has been downloaded.`,
        })
      }
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "There was an error exporting your data. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          disabled={disabled || isExporting}
          data-testid="button-export"
        >
          <Download className="h-4 w-4 mr-2" />
          {isExporting ? 'Exporting...' : 'Export'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {exportOptions.map((option) => {
          const IconComponent = option.icon
          return (
            <DropdownMenuItem
              key={option.format}
              onClick={() => handleExport(option.format)}
              disabled={isExporting}
              data-testid={`export-${option.format}`}
              className="cursor-pointer"
            >
              <IconComponent className="h-4 w-4 mr-3" />
              <div className="flex flex-col">
                <span className="font-medium">{option.label}</span>
                <span className="text-xs text-muted-foreground">
                  {option.description}
                </span>
              </div>
            </DropdownMenuItem>
          )
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled className="text-xs text-muted-foreground">
          File will be saved as: {filename}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}