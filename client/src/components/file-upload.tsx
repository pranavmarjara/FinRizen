import { useState, useCallback } from "react"
import { Upload, FileText, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface UploadedFile {
  id: string
  name: string
  size: number
  type: string
}

interface FileUploadProps {
  onFilesUploaded?: (files: UploadedFile[]) => void
  acceptedTypes?: string[]
  maxFiles?: number
}

export function FileUpload({ 
  onFilesUploaded, 
  acceptedTypes = [".pdf", ".xlsx", ".xls", ".csv"], 
  maxFiles = 5 
}: FileUploadProps) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  const handleFileUpload = useCallback(async (files: FileList) => {
    setIsUploading(true)
    const newFiles: UploadedFile[] = []
    
    for (let i = 0; i < Math.min(files.length, maxFiles - uploadedFiles.length); i++) {
      const file = files[i]
      const uploadedFile: UploadedFile = {
        id: `${Date.now()}-${i}`,
        name: file.name,
        size: file.size,
        type: file.type
      }
      newFiles.push(uploadedFile)
    }
    
    const updatedFiles = [...uploadedFiles, ...newFiles]
    setUploadedFiles(updatedFiles)
    onFilesUploaded?.(updatedFiles)
    
    // todo: remove mock functionality - simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 1000))
    setIsUploading(false)
    console.log('Files uploaded:', newFiles)
  }, [uploadedFiles, maxFiles, onFilesUploaded])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileUpload(files)
    }
  }, [handleFileUpload])

  const removeFile = (id: string) => {
    const updatedFiles = uploadedFiles.filter(file => file.id !== id)
    setUploadedFiles(updatedFiles)
    onFilesUploaded?.(updatedFiles)
    console.log('File removed:', id)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="space-y-4">
      <Card
        className={cn(
          "border-2 border-dashed transition-colors cursor-pointer hover-elevate",
          isDragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25",
          isUploading && "opacity-50 pointer-events-none"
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
          {isUploading && (
            <div className="mt-4 text-sm text-primary">Uploading...</div>
          )}
        </CardContent>
      </Card>

      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Uploaded Files ({uploadedFiles.length})</h4>
          {uploadedFiles.map((file) => (
            <Card key={file.id} className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium" data-testid={`text-filename-${file.id}`}>
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(file.id)}
                  data-testid={`button-remove-${file.id}`}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}