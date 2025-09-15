import { useState, useCallback } from "react"
import { Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { FinancialReport } from "@shared/schema"

interface FileUploadProps {
  onFilesUploaded?: () => void
  acceptedTypes?: string[]
  maxFiles?: number
}

export function FileUpload({ 
  onFilesUploaded, 
  acceptedTypes = [".pdf", ".xlsx", ".xls", ".csv"], 
  maxFiles = 5 
}: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const uploadMutation = useMutation({
    mutationFn: async (file: File): Promise<FinancialReport> => {
      const formData = new FormData()
      formData.append('file', file)
      
      const response = await fetch('/api/reports/upload', {
        method: 'POST',
        body: formData,
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Upload failed: ${errorText}`)
      }
      
      return response.json()
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive"
      })
    },
    onSuccess: () => {
      // Invalidate queries to refresh reports list and analysis data
      queryClient.invalidateQueries({ queryKey: ['/api/reports'] })
      queryClient.invalidateQueries({ queryKey: ['/api/analysis/latest'] })
      onFilesUploaded?.()
    }
  })

  const handleFileUpload = useCallback(async (files: FileList) => {
    setIsUploading(true)
    const filesToUpload = Array.from(files).slice(0, maxFiles)
    
    try {
      // Upload files in parallel
      const uploadPromises = filesToUpload.map(file => uploadMutation.mutateAsync(file))
      await Promise.all(uploadPromises)
      
      toast({
        title: "Upload Successful",
        description: `${filesToUpload.length} file(s) uploaded successfully`
      })
      
    } catch (error) {
      console.error('Upload error:', error)
      // Individual file errors are handled by the mutation's onError
    } finally {
      setIsUploading(false)
    }
  }, [maxFiles, uploadMutation, toast])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileUpload(files)
    }
  }, [handleFileUpload])


  return (
    <div className="space-y-4">
      <Card
        className={cn(
          "border-2 border-dashed transition-colors cursor-pointer hover-elevate",
          isDragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25",
          (isUploading || uploadMutation.isPending) && "opacity-50 pointer-events-none"
        )}
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={() => setIsDragOver(false)}
        onClick={() => {
          const input = document.createElement('input')
          input.type = 'file'
          input.multiple = true
          input.accept = acceptedTypes.join(',')
          input.onchange = (e) => {
            const files = (e.target as HTMLInputElement).files
            if (files) handleFileUpload(files)
          }
          input.click()
        }}
        data-testid="dropzone-upload"
      >
        <CardContent className="flex flex-col items-center justify-center p-8 text-center">
          <Upload className="h-10 w-10 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">Upload Financial Reports</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Drag and drop your files here, or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            Supported formats: {acceptedTypes.join(', ')} • Max {maxFiles} files
          </p>
          {(isUploading || uploadMutation.isPending) && (
            <div className="mt-4 text-sm text-primary">
              {uploadMutation.isPending ? "Uploading files..." : "Processing..."}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  )
}