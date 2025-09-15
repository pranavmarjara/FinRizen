import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export interface ChartDataPoint {
  period: string
  value: number
  label?: string
  [key: string]: any
}

interface FinancialChartProps {
  title: string
  data: ChartDataPoint[]
  type: 'line' | 'bar' | 'pie'
  dataKey?: string
  valueFormatter?: (value: number) => string
  className?: string
  trend?: 'up' | 'down' | 'neutral'
  subtitle?: string
}

const CHART_COLORS = {
  primary: 'hsl(var(--chart-1))',
  secondary: 'hsl(var(--chart-2))',
  tertiary: 'hsl(var(--chart-3))',
  quaternary: 'hsl(var(--chart-4))',
  quinary: 'hsl(var(--chart-5))'
}

const PIE_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.secondary, 
  CHART_COLORS.tertiary,
  CHART_COLORS.quaternary,
  CHART_COLORS.quinary
]

export function FinancialChart({ 
  title, 
  data, 
  type, 
  dataKey = 'value',
  valueFormatter = (value) => value.toLocaleString(),
  className,
  trend,
  subtitle
}: FinancialChartProps) {
  const getTrendBadge = () => {
    if (!trend) return null
    
    const trendConfig = {
      up: { variant: 'default' as const, text: 'Positive Trend' },
      down: { variant: 'destructive' as const, text: 'Negative Trend' },
      neutral: { variant: 'secondary' as const, text: 'Stable' }
    }
    
    const config = trendConfig[trend]
    return (
      <Badge variant={config.variant} className="text-xs">
        {config.text}
      </Badge>
    )
  }

  const renderChart = () => {
    const commonProps = {
      width: undefined,
      height: undefined,
      data,
      margin: { top: 5, right: 30, left: 20, bottom: 5 }
    }

    switch (type) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="period" 
                className="text-xs" 
                axisLine={false}
                tickLine={false}
              />
              <YAxis 
                className="text-xs" 
                axisLine={false}
                tickLine={false}
                tickFormatter={valueFormatter}
              />
              <Tooltip 
                formatter={(value: number) => [valueFormatter(value), title]}
                labelClassName="text-sm font-medium"
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px'
                }}
              />
              <Line 
                type="monotone" 
                dataKey={dataKey} 
                stroke={CHART_COLORS.primary} 
                strokeWidth={2}
                dot={{ r: 4, fill: CHART_COLORS.primary }}
                activeDot={{ r: 6, fill: CHART_COLORS.primary }}
              />
            </LineChart>
          </ResponsiveContainer>
        )
        
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart {...commonProps}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis 
                dataKey="period" 
                className="text-xs"
                axisLine={false}
                tickLine={false}
              />
              <YAxis 
                className="text-xs"
                axisLine={false}
                tickLine={false}
                tickFormatter={valueFormatter}
              />
              <Tooltip 
                formatter={(value: number) => [valueFormatter(value), title]}
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px'
                }}
              />
              <Bar 
                dataKey={dataKey} 
                fill={CHART_COLORS.primary}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )
        
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ period, value }) => `${period}: ${valueFormatter(value)}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey={dataKey}
              >
                {data.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={PIE_COLORS[index % PIE_COLORS.length]} 
                  />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: number) => [valueFormatter(value), title]}
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        )
        
      default:
        return <div className="flex items-center justify-center h-64 text-muted-foreground">Unsupported chart type</div>
    }
  }

  return (
    <Card className={cn("hover-elevate", className)} data-testid={`chart-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
          )}
        </div>
        {getTrendBadge()}
      </CardHeader>
      <CardContent>
        {renderChart()}
      </CardContent>
    </Card>
  )
}