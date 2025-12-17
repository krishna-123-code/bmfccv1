import { useState } from "react";
import SectionLoader from "@/components/SectionLoader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, X, FileText, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { FileUploadList } from "@/components/ui/file-upload-progress";

interface ActionUpdateFormProps {
  complaintId: string;
  onSubmit?: (data: ActionFormData) => void;
}

export interface ActionFormData {
  status: string;
  notes: string;
  files: File[];
}

const ActionUpdateForm = ({ complaintId, onSubmit }: ActionUpdateFormProps) => {
  const { toast } = useToast();
  const [status, setStatus] = useState("");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Array<{
    id: string;
    fileName: string;
    fileType: string;
    progress: number;
    status: "uploading" | "success" | "error";
    error?: string;
  }>>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!status) {
      toast({
        title: "Status Required",
        description: "Please select a status before submitting.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      // Update complaint status
      const { error: updateError } = await supabase
        .from('complaints')
        .update({ status })
        .eq('id', complaintId);

      if (updateError) throw updateError;

      // Insert complaint update if notes provided
      if (notes) {
        const { error: insertError } = await supabase
          .from('complaint_updates')
          .insert({
            complaint_id: complaintId,
            status: status as any,
            update_text: notes,
          });

        if (insertError) throw insertError;
      }

      // Upload files using edge function if any
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const uploadId = `${file.name}-${Date.now()}`;
        
        // Initialize progress
        setUploadProgress(prev => [...prev, {
          id: uploadId,
          fileName: file.name,
          fileType: file.type,
          progress: 0,
          status: "uploading"
        }]);

        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) throw new Error('Not authenticated');

          const SUPABASE_URL = 'https://felmkymspbhydbhrqxog.supabase.co';

          // Update progress: creating upload URL
          setUploadProgress(prev => prev.map(u => 
            u.id === uploadId ? { ...u, progress: 10 } : u
          ));

          // Create signed upload URL
          const createRes = await fetch(
            `${SUPABASE_URL}/functions/v1/complaint-upload/create-upload`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                complaint_id: complaintId,
                filename: file.name,
              }),
            }
          );

          if (!createRes.ok) throw new Error('Failed to create upload URL');
          
          const { upload_url, file_key, token } = await createRes.json();

          // Update progress: uploading file
          setUploadProgress(prev => prev.map(u => 
            u.id === uploadId ? { ...u, progress: 30 } : u
          ));

          // Upload file to signed URL
          const uploadRes = await fetch(upload_url, {
            method: 'PUT',
            body: file,
            headers: {
              'Content-Type': file.type,
              'x-upsert': 'true',
            },
          });

          if (!uploadRes.ok) throw new Error('Failed to upload file');

          // Update progress: finalizing
          setUploadProgress(prev => prev.map(u => 
            u.id === uploadId ? { ...u, progress: 70 } : u
          ));

          // Finalize upload
          const finalizeRes = await fetch(
            `${SUPABASE_URL}/functions/v1/complaint-upload/finalize`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${session.access_token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                complaint_id: complaintId,
                file_key,
                file_name: file.name,
                document_type: 'proof_of_work',
                description: 'Authority uploaded document',
                status,
                note: notes,
              }),
            }
          );

          if (!finalizeRes.ok) throw new Error('Failed to finalize upload');

          // Update progress: complete
          setUploadProgress(prev => prev.map(u => 
            u.id === uploadId ? { ...u, progress: 100, status: "success" } : u
          ));
        } catch (fileError) {
          console.error('Error uploading file:', fileError);
          setUploadProgress(prev => prev.map(u => 
            u.id === uploadId ? { 
              ...u, 
              status: "error", 
              error: "Upload failed. Please try again." 
            } : u
          ));
        }
      }

      const formData: ActionFormData = {
        status,
        notes,
        files,
      };

      if (onSubmit) {
        onSubmit(formData);
      }

      toast({
        title: "Update Submitted",
        description: "Your action update has been recorded successfully.",
      });

      // Reset form
      setStatus("");
      setNotes("");
      setFiles([]);
      setUploadProgress([]);
    } catch (error) {
      console.error('Error submitting update:', error);
      toast({
        title: "Submission Failed",
        description: "Failed to submit update. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {submitting && (
        <SectionLoader 
          message="Updating Complaint Status" 
          submessage="Uploading documents and recording your action update..."
        />
      )}
      <form onSubmit={handleSubmit} className="space-y-6 bg-card border border-border rounded-lg p-6 shadow-sm">
      <div>
        <h3 className="text-xl font-serif font-bold mb-4">Take Action</h3>
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Update Status *</Label>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger id="status">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="work_started">Work Started</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Action Notes</Label>
        <Textarea
          id="notes"
          placeholder="Describe the action taken, findings, or next steps..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={5}
          className="resize-none"
        />
      </div>

      <div className="space-y-2">
        <Label>Upload Proof / Documents</Label>
        <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
          <input
            type="file"
            multiple
            accept="image/*,.pdf,.doc,.docx"
            onChange={handleFileChange}
            className="hidden"
            id="file-upload"
          />
          <label htmlFor="file-upload" className="cursor-pointer">
            <Upload className="mx-auto mb-2 text-muted-foreground" size={32} />
            <p className="text-sm text-muted-foreground">
              Click to upload images, PDFs, or documents
            </p>
          </label>
        </div>

        {files.length > 0 && (
          <div className="mt-4 space-y-2">
            {files.map((file, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-muted rounded-lg"
              >
                <div className="flex items-center gap-2">
                  {file.type.startsWith("image/") ? (
                    <ImageIcon size={18} className="text-primary" />
                  ) : (
                    <FileText size={18} className="text-primary" />
                  )}
                  <span className="text-sm truncate max-w-[200px]">{file.name}</span>
                  <span className="text-xs text-muted-foreground">
                    ({(file.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(index)}
                >
                  <X size={16} />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* File Upload Progress */}
      {uploadProgress.length > 0 && (
        <div className="space-y-2">
          <Label>Upload Progress</Label>
          <FileUploadList uploads={uploadProgress} />
        </div>
      )}

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? "Submitting..." : "Submit Update"}
      </Button>
    </form>
    </>
  );
};

export default ActionUpdateForm;
