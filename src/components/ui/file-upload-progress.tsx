import { Progress } from "@/components/ui/progress";
import { FileText, Image as ImageIcon, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileUploadProgressProps {
  fileName: string;
  fileType: string;
  progress: number;
  status: "uploading" | "success" | "error";
  error?: string;
}

export const FileUploadProgress = ({
  fileName,
  fileType,
  progress,
  status,
  error,
}: FileUploadProgressProps) => {
  const isImage = fileType.startsWith("image/");

  return (
    <div className="p-4 bg-card border border-border rounded-lg space-y-3 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className={cn(
          "p-2 rounded-lg transition-colors",
          status === "success" && "bg-green-100 dark:bg-green-900/20",
          status === "error" && "bg-red-100 dark:bg-red-900/20",
          status === "uploading" && "bg-primary/10"
        )}>
          {isImage ? (
            <ImageIcon size={20} className={cn(
              status === "success" && "text-green-600 dark:text-green-400",
              status === "error" && "text-red-600 dark:text-red-400",
              status === "uploading" && "text-primary"
            )} />
          ) : (
            <FileText size={20} className={cn(
              status === "success" && "text-green-600 dark:text-green-400",
              status === "error" && "text-red-600 dark:text-red-400",
              status === "uploading" && "text-primary"
            )} />
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{fileName}</p>
          <div className="flex items-center gap-2 mt-1">
            {status === "uploading" && (
              <>
                <Loader2 size={14} className="animate-spin text-primary" />
                <span className="text-xs text-muted-foreground">
                  {progress}% uploaded
                </span>
              </>
            )}
            {status === "success" && (
              <>
                <CheckCircle2 size={14} className="text-green-600 dark:text-green-400" />
                <span className="text-xs text-green-600 dark:text-green-400">
                  Upload complete
                </span>
              </>
            )}
            {status === "error" && (
              <>
                <XCircle size={14} className="text-red-600 dark:text-red-400" />
                <span className="text-xs text-red-600 dark:text-red-400">
                  {error || "Upload failed"}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {status === "uploading" && (
        <Progress value={progress} className="h-1.5" />
      )}
    </div>
  );
};

interface FileUploadListProps {
  uploads: Array<{
    id: string;
    fileName: string;
    fileType: string;
    progress: number;
    status: "uploading" | "success" | "error";
    error?: string;
  }>;
}

export const FileUploadList = ({ uploads }: FileUploadListProps) => {
  if (uploads.length === 0) return null;

  return (
    <div className="space-y-2">
      {uploads.map((upload) => (
        <FileUploadProgress
          key={upload.id}
          fileName={upload.fileName}
          fileType={upload.fileType}
          progress={upload.progress}
          status={upload.status}
          error={upload.error}
        />
      ))}
    </div>
  );
};
