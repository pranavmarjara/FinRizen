import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export interface FinancialMetric {
  title: string
  value: string
  change?: number
  trend: 'up' | 'down' | 'neutral'
  description?: string
  status?: 'good' | 'warning' | 'danger'
}

interface FinancialMetricCardProps {
  metric: FinancialMetric
  className?: string
}

export function FinancialMetricCard({ metric, className }: FinancialMetricCardProps) {
  const getTrendIcon = () => {
    switch (metric.trend) {
      case 'up':
        return <TrendingUp className="h-4 w-4" />
      case 'down':
        return <TrendingDown className="h-4 w-4" />
      default:
        return <Minus className="h-4 w-4" />
    }
  }

  const getTrendColor = () => {
    if (metric.status) {
      switch (metric.status) {
        case 'good':
          return 'text-chart-1'
        case 'warning':
          return 'text-chart-3'
        case 'danger':
          return 'text-destructive'
      }
    }
    
    switch (metric.trend) {
      case 'up':
        return 'text-chart-1'
      case 'down':
        return 'text-destructive'
      default:
        return 'text-muted-foreground'
    }
  }

  const getStatusBadge = () => {
    if (!metric.status) return null
    
    const variants: Record<string, 'default' | 'secondary' | 'destructive'> = {
      good: 'default',
      warning: 'secondary', 
      danger: 'destructive'
    }
    
    return (
      <Badge variant={variants[metric.status]} className="text-xs">
        {metric.status.toUpperCase()}
      </Badge>
    )
  }

  return (
    <Card className={cn("hover-elevate", className)} data-testid={`card-metric-${metric.title.toLowerCase().replace(/\s+/g, '-')}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {metric.title}
        </CardTitle>
        {getStatusBadge()}
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold" data-testid={`text-value-${metric.title.toLowerCase().replace(/\s+/g, '-')}`}>
              {metric.value}
            </div>
            {metric.description && (
              <p className="text-xs text-muted-foreground mt-1">
                {metric.description}
              </p>
            )}
          </div>
          {metric.change !== undefined && (
            <div className={cn("flex items-center gap-1", getTrendColor())}>
              {getTrendIcon()}
              <span className="text-sm font-medium">
                {Math.abs(metric.change)}%
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}