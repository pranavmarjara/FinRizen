import { useState, useEffect } from "react"
import { FileUpload } from "@/components/file-upload"
import { FinancialMetricCard } from "@/components/financial-metric-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileText, AlertTriangle, TrendingUp, CheckCircle, Upload as UploadIcon, Trash2 } from "lucide-react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import { Link } from "wouter"
import type { AnalysisResult, FinancialReport } from "@shared/schema"

interface UploadedFile {
  id: string
  name: string
  size: number
  type: string
  status: 'uploading' | 'uploaded' | 'processing' | 'processed' | 'failed'
  reportId: string
  error?: string
}

// Utility function to transform backend FinancialReport to UploadedFile interface
function transformReportToUploadedFile(report: FinancialReport): UploadedFile {
  return {
    id: report.id,
    name: report.originalName,
    size: report.fileSize,
    type: report.fileType,
    status: report.status as UploadedFile['status'],
    reportId: report.id,
    error: report.processingError || undefined
  }
}

export default function Upload() {
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Query for uploaded reports - this is now our primary source of truth
  const { data: reports, isLoading: reportsLoading } = useQuery<FinancialReport[]>({
    queryKey: ['/api/reports'],
    refetchInterval: 5000, // Check every 5 seconds for processing updates
  })

  // Transform backend reports to UploadedFile interface for UI consistency
  const uploadedFiles: UploadedFile[] = reports ? reports.map(transformReportToUploadedFile) : []

  // Query for latest analysis
  const { data: analysisData, isLoading: isAnalysisLoading } = useQuery<AnalysisResult>({
    queryKey: ['/api/analysis/latest'],
    retry: false,
    refetchInterval: 10000, // Check every 10 seconds for new analysis
  })

  // Mutation to trigger manual analysis
  const triggerAnalysisMutation = useMutation({
    mutationFn: async (reportIds: string[]) => {
      const response = await fetch('/api/analysis/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportIds }),
        credentials: 'include'
      })
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Analysis failed' }))
        throw new Error(errorData.error || 'Analysis failed')
      }
      
      return response.json()
    },
    onSuccess: () => {
      toast({
        title: "Analysis started",
        description: "Financial analysis has been triggered successfully.",
      })
      queryClient.invalidateQueries({ queryKey: ['/api/analysis/latest'] })
    },
    onError: (error) => {
      toast({
        title: "Analysis failed",
        description: error.message,
        variant: "destructive"
      })
    }
  })

  // Mutation to delete a report
  const deleteReportMutation = useMutation({
    mutationFn: async (reportId: string) => {
      const response = await fetch(`/api/reports/${reportId}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Delete failed' }))
        throw new Error(errorData.error || 'Delete failed')
      }
      
      return response.json()
    },
    onSuccess: () => {
      toast({
        title: "Report deleted",
        description: "Financial report has been deleted successfully.",
      })
      queryClient.invalidateQueries({ queryKey: ['/api/reports'] })
      queryClient.invalidateQueries({ queryKey: ['/api/analysis/latest'] })
    },
    onError: (error) => {
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive"
      })
    }
  })

  const handleFilesUploaded = () => {
    // Files are automatically reflected through the reports query
    // The query will refetch and show the new uploads
  }

  const handleTriggerAnalysis = () => {
    // Use backend reports as source of truth instead of local state
    const processedReportIds = (reports || [])
      .filter(r => r.status === 'uploaded' || r.status === 'processed')
      .map(r => r.id)
    
    if (processedReportIds.length > 0) {
      triggerAnalysisMutation.mutate(processedReportIds)
    } else {
      toast({
        title: "No reports to analyze",
        description: "Please upload and process financial reports first.",
        variant: "destructive"
      })
    }
  }

  const handleDeleteReport = (reportId: string) => {
    deleteReportMutation.mutate(reportId)
  }

  // Transform backend metrics to frontend format
  const transformMetrics = (metrics: any[]) => {
    if (!metrics || metrics.length === 0) return []

    return metrics.slice(0, 3).map(metric => {
      let displayValue = ""
      
      if (metric.stringValue) {
        displayValue = metric.stringValue
      } else if (metric.value !== null) {
        switch (metric.metricType) {
          case 'revenue_growth':
          case 'expense_ratio':
            displayValue = `${metric.value.toFixed(1)}%`
            break
          case 'burn_rate':
          case 'revenue':
          case 'cash':
            displayValue = new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              minimumFractionDigits: 0,
              maximumFractionDigits: 0
            }).format(metric.value)
            break
          case 'cash_runway':
            displayValue = `${metric.value.toFixed(1)} months`
            break
          default:
            displayValue = metric.value.toString()
        }
      } else {
        displayValue = "N/A"
      }

      return {
        title: metric.metricType.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
        value: displayValue,
        change: metric.change || undefined,
        trend: metric.trend || 'neutral',
        status: metric.status || 'good',
        description: metric.description || ""
      }
    })
  }

  // Check processing status using backend reports data
  const isProcessing = uploadedFiles.some(f => f.status === 'uploading' || f.status === 'processing')
  const hasProcessedFiles = uploadedFiles.some(f => f.status === 'uploaded' || f.status === 'processed')
  const allFilesProcessed = uploadedFiles.length > 0 && uploadedFiles.every(f => 
    f.status === 'uploaded' || f.status === 'processed' || f.status === 'failed'
  )
  const hasFailedFiles = uploadedFiles.some(f => f.status === 'failed')

  // Analysis results
  const displayMetrics = analysisData ? transformMetrics(analysisData.metrics) : []
  const hasAnalysisResults = analysisData && (analysisData.metrics.length > 0 || analysisData.risks.length > 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Upload Financial Reports</h1>
          <p className="text-muted-foreground">
            Upload your financial documents for AI-powered analysis
          </p>
        </div>
        {hasProcessedFiles && !hasAnalysisResults && (
          <Button 
            onClick={handleTriggerAnalysis}
            disabled={triggerAnalysisMutation.isPending || isProcessing}
            data-testid="button-trigger-analysis"
          >
            <TrendingUp className="h-4 w-4 mr-2" />
            {triggerAnalysisMutation.isPending ? 'Starting Analysis...' : 'Trigger Analysis'}
          </Button>
        )}
      </div>

      {/* Upload Section */}
      <FileUpload onFilesUploaded={handleFilesUploaded} />

      {/* Uploaded Files Display */}
      {uploadedFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Uploaded Reports ({uploadedFiles.length})
              </span>
              {hasFailedFiles && (
                <Badge variant="destructive">
                  {uploadedFiles.filter(f => f.status === 'failed').length} Failed
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {uploadedFiles.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium" data-testid={`text-filename-${file.id}`}>
                      {file.name}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                      <span>•</span>
                      <Badge 
                        variant={file.status === 'failed' ? 'destructive' : file.status === 'processed' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {file.status}
                      </Badge>
                      {file.error && (
                        <>
                          <span>•</span>
                          <span className="text-destructive">{file.error}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteReport(file.reportId)}
                  disabled={deleteReportMutation.isPending}
                  data-testid={`button-delete-${file.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Processing Status */}
      {isProcessing && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full"></div>
              <div>
                <h3 className="font-medium">Processing Financial Reports</h3>
                <p className="text-sm text-muted-foreground">
                  Uploading and analyzing your documents...
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Analysis Results */}
      {hasAnalysisResults && (
        <div className="space-y-6">
          <Card className="border-chart-1/20 bg-chart-1/5">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-chart-1" />
                <div>
                  <h3 className="font-medium text-chart-1">Analysis Complete</h3>
                  <p className="text-sm text-muted-foreground">
                    Financial health assessment completed successfully
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {displayMetrics.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Key Insights
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {displayMetrics.map((metric, index) => (
                  <FinancialMetricCard key={index} metric={metric} />
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Analysis Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Documents Processed</span>
                  <Badge variant="default">{analysisData.reports.length}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Metrics Extracted</span>
                  <Badge variant="default">{analysisData.metrics.length}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Risks Identified</span>
                  <Badge variant={analysisData.risks.length > 0 ? "destructive" : "default"}>
                    {analysisData.risks.length}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Overall Score</span>
                  <Badge variant="default">
                    {analysisData.session.overallScore || 'N/A'}/100
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Next Steps
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link to="/">
                  <Button variant="outline" className="w-full justify-start">
                    <FileText className="h-4 w-4 mr-2" />
                    View Full Dashboard
                  </Button>
                </Link>
                {analysisData.risks.length > 0 && (
                  <Button variant="outline" className="w-full justify-start">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Review {analysisData.risks.length} Risk Alert{analysisData.risks.length !== 1 ? 's' : ''}
                  </Button>
                )}
                <Button variant="outline" className="w-full justify-start">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Download Report
                </Button>
              </CardContent>
            </Card>
          </div>

          {analysisData.session.summary && (
            <Card>
              <CardHeader>
                <CardTitle>Executive Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{analysisData.session.summary}</p>
                {analysisData.session.recommendations && analysisData.session.recommendations.length > 0 && (
                  <div className="mt-4">
                    <h4 className="font-medium mb-2">Key Recommendations:</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      {analysisData.session.recommendations.slice(0, 3).map((rec, index) => (
                        <li key={index}>• {rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Processing Complete but No Analysis */}
      {allFilesProcessed && !hasAnalysisResults && !isAnalysisLoading && (
        <Card className="border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <div>
                <h3 className="font-medium">Files Processed - Analysis Pending</h3>
                <p className="text-sm text-muted-foreground">
                  Your files have been uploaded successfully. Click "Trigger Analysis" to generate insights.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {reportsLoading && (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full"></div>
              <div>
                <h3 className="font-medium">Loading Reports</h3>
                <p className="text-sm text-muted-foreground">
                  Fetching your uploaded financial reports...
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Getting Started */}
      {!reportsLoading && uploadedFiles.length === 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UploadIcon className="h-5 w-5" />
              Getting Started
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Upload your financial documents to begin the analysis process. Our AI will extract key metrics, 
                identify risks, and provide actionable insights.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <h4 className="font-medium mb-2">Supported Documents</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Annual Reports (PDF)</li>
                    <li>• P&L Statements (Excel/PDF)</li>
                    <li>• Balance Sheets (Excel/PDF)</li>
                    <li>• Cash Flow Statements (Excel/PDF)</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Analysis Features</h4>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Revenue & profitability trends</li>
                    <li>• Cash flow & runway analysis</li>
                    <li>• Risk detection & alerts</li>
                    <li>• Financial health scoring</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}