import { useState } from "react"
import { FileUpload } from "@/components/file-upload"
import { FinancialMetricCard } from "@/components/financial-metric-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileText, AlertTriangle, TrendingUp, CheckCircle, Upload as UploadIcon } from "lucide-react"

interface UploadedFile {
  id: string
  name: string
  size: number
  type: string
}

export default function Upload() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisComplete, setAnalysisComplete] = useState(false)

  const handleFilesUploaded = (files: UploadedFile[]) => {
    setUploadedFiles(files)
    console.log('Files uploaded for analysis:', files)
  }

  const handleStartAnalysis = async () => {
    if (uploadedFiles.length === 0) return
    
    setIsAnalyzing(true)
    console.log('Starting analysis of uploaded files:', uploadedFiles)
    
    // todo: remove mock functionality - simulate analysis
    await new Promise(resolve => setTimeout(resolve, 3000))
    
    setIsAnalyzing(false)
    setAnalysisComplete(true)
  }

  // todo: remove mock functionality - mock analysis results
  const mockResults = [
    {
      title: "Revenue Growth",
      value: "$2.4M",
      change: 23.5,
      trend: "up" as const,
      status: "good" as const,
      description: "Quarterly revenue increase"
    },
    {
      title: "Risk Score",
      value: "Medium",
      change: undefined,
      trend: "neutral" as const,
      status: "warning" as const,
      description: "3 risks identified"
    },
    {
      title: "Cash Position",
      value: "$890K",
      change: 12.8,
      trend: "up" as const,
      status: "good" as const,
      description: "Available cash reserves"
    }
  ]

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
        {uploadedFiles.length > 0 && !analysisComplete && (
          <Button 
            onClick={handleStartAnalysis}
            disabled={isAnalyzing}
            data-testid="button-start-analysis"
          >
            <TrendingUp className="h-4 w-4 mr-2" />
            {isAnalyzing ? 'Analyzing...' : 'Start Analysis'}
          </Button>
        )}
      </div>

      {/* Upload Section */}
      <FileUpload onFilesUploaded={handleFilesUploaded} />

      {/* Analysis Progress */}
      {isAnalyzing && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full"></div>
              <div>
                <h3 className="font-medium">Analyzing Financial Reports</h3>
                <p className="text-sm text-muted-foreground">
                  Processing {uploadedFiles.length} file{uploadedFiles.length > 1 ? 's' : ''} with AI-powered analysis...
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Analysis Results */}
      {analysisComplete && (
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

          <div>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Key Insights
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mockResults.map((metric, index) => (
                <FinancialMetricCard key={index} metric={metric} />
              ))}
            </div>
          </div>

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
                  <Badge variant="default">{uploadedFiles.length}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Metrics Extracted</span>
                  <Badge variant="default">47</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Risks Identified</span>
                  <Badge variant="destructive">3</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Confidence Score</span>
                  <Badge variant="default">94%</Badge>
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
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="h-4 w-4 mr-2" />
                  View Full Dashboard
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Review Risk Alerts
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Download Report
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Getting Started */}
      {uploadedFiles.length === 0 && (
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