import { AlertTriangle, TrendingDown, DollarSign, Clock } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface RiskItem {
  id: string
  title: string
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  category: 'liquidity' | 'profitability' | 'debt' | 'operational'
  recommendation?: string
  impact?: string
}

interface RiskAlertProps {
  risks: RiskItem[]
  onViewDetails?: (riskId: string) => void
  className?: string
}

const severityConfig = {
  low: {
    variant: 'default' as const,
    color: 'text-chart-1',
    bgColor: 'bg-chart-1/10',
    borderColor: 'border-chart-1/20'
  },
  medium: {
    variant: 'secondary' as const,
    color: 'text-chart-3',
    bgColor: 'bg-chart-3/10',
    borderColor: 'border-chart-3/20'
  },
  high: {
    variant: 'destructive' as const,
    color: 'text-destructive',
    bgColor: 'bg-destructive/10',
    borderColor: 'border-destructive/20'
  },
  critical: {
    variant: 'destructive' as const,
    color: 'text-destructive',
    bgColor: 'bg-destructive/20',
    borderColor: 'border-destructive/30'
  }
}

const categoryIcons = {
  liquidity: DollarSign,
  profitability: TrendingDown,
  debt: AlertTriangle,
  operational: Clock
}

export function RiskAlert({ risks, onViewDetails, className }: RiskAlertProps) {
  if (risks.length === 0) {
    return (
      <Alert className={cn("border-chart-1/20 bg-chart-1/5", className)}>
        <AlertTriangle className="h-4 w-4 text-chart-1" />
        <AlertTitle className="text-chart-1">All Clear</AlertTitle>
        <AlertDescription>
          No significant financial risks detected in the current analysis.
        </AlertDescription>
      </Alert>
    )
  }

  const criticalRisks = risks.filter(risk => risk.severity === 'critical')
  const highRisks = risks.filter(risk => risk.severity === 'high')
  const mediumRisks = risks.filter(risk => risk.severity === 'medium')
  const lowRisks = risks.filter(risk => risk.severity === 'low')

  const displayRisks = [...criticalRisks, ...highRisks, ...mediumRisks, ...lowRisks].slice(0, 3)
  const remainingCount = risks.length - displayRisks.length

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Risk Alerts</h3>
        <div className="flex gap-2">
          {criticalRisks.length > 0 && (
            <Badge variant="destructive" className="text-xs">
              {criticalRisks.length} Critical
            </Badge>
          )}
          {highRisks.length > 0 && (
            <Badge variant="destructive" className="text-xs">
              {highRisks.length} High
            </Badge>
          )}
          {mediumRisks.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {mediumRisks.length} Medium
            </Badge>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {displayRisks.map((risk) => {
          const config = severityConfig[risk.severity]
          const IconComponent = categoryIcons[risk.category]
          
          return (
            <Alert 
              key={risk.id} 
              className={cn(
                "hover-elevate transition-all",
                config.bgColor,
                config.borderColor
              )}
              data-testid={`alert-risk-${risk.id}`}
            >
              <div className="flex items-start gap-3">
                <IconComponent className={cn("h-4 w-4 mt-0.5", config.color)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTitle className="text-sm font-medium">
                      {risk.title}
                    </AlertTitle>
                    <Badge variant={config.variant} className="text-xs">
                      {risk.severity.toUpperCase()}
                    </Badge>
                  </div>
                  <AlertDescription className="text-sm mb-2">
                    {risk.description}
                  </AlertDescription>
                  {risk.impact && (
                    <p className="text-xs text-muted-foreground mb-2">
                      <strong>Impact:</strong> {risk.impact}
                    </p>
                  )}
                  {risk.recommendation && (
                    <p className="text-xs font-medium">
                      <strong>Recommendation:</strong> {risk.recommendation}
                    </p>
                  )}
                </div>
                {onViewDetails && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetails(risk.id)}
                    data-testid={`button-view-details-${risk.id}`}
                  >
                    View Details
                  </Button>
                )}
              </div>
            </Alert>
          )
        })}
      </div>

      {remainingCount > 0 && (
        <div className="text-center">
          <Button variant="outline" size="sm">
            View {remainingCount} more risk{remainingCount > 1 ? 's' : ''}
          </Button>
        </div>
      )}
    </div>
  )
}