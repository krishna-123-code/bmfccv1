import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Upload, FileText, X, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Complaint {
  id: string;
  title: string;
  status: string;
}

const AuthorityUploadReport = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState("");
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAssignedComplaints();
  }, []);

  const fetchAssignedComplaints = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("complaints")
      .select("id, title, status")
      .eq("assigned_authority_id", user.id)
      .in("status", ["completed", "work_started"])
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Error fetching complaints:", error);
    } else if (data) {
      setComplaints(data);
    }
  };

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

    if (!title || files.length === 0 || !selectedComplaint || !user) {
      toast({
        title: "Missing Information",
        description: "Please select a complaint, provide a title and upload at least one file.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Upload files to storage
      const uploadedUrls: string[] = [];
      
      for (const file of files) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('authority-reports')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('authority-reports')
          .getPublicUrl(filePath);

        uploadedUrls.push(publicUrl);
      }

      // Create authority report record
      const { error: insertError } = await supabase
        .from('authority_reports')
        .insert({
          complaint_id: selectedComplaint,
          authority_id: user.id,
          title: title,
          description: notes || null,
          report_url: uploadedUrls.join(','),
          status: 'submitted'
        });

      if (insertError) throw insertError;

      toast({
        title: "Report Uploaded",
        description: "Your report has been submitted successfully.",
      });

      // Reset form
      setTitle("");
      setNotes("");
      setFiles([]);
      setSelectedComplaint("");
      fetchAssignedComplaints();
    } catch (error) {
      console.error("Error uploading report:", error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout role="authority">
      <div className="space-y-6 max-w-3xl mx-auto animate-fade-in">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-full">
            <Upload className="text-primary" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Upload Report</h1>
            <p className="text-muted-foreground mt-1">
              Submit action reports, proof documents, and field photos
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-card border border-border rounded-lg p-6 shadow-sm space-y-6">
          <div className="space-y-2">
            <Label htmlFor="complaint">Select Complaint *</Label>
            <Select value={selectedComplaint} onValueChange={setSelectedComplaint}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a complaint to report on" />
              </SelectTrigger>
              <SelectContent>
                {complaints.map((complaint) => (
                  <SelectItem key={complaint.id} value={complaint.id}>
                    {complaint.title} ({complaint.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Report Title *</Label>
            <Input
              id="title"
              placeholder="e.g., Road Repair Progress - Ward 5"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Description / Notes</Label>
            <Textarea
              id="notes"
              placeholder="Provide additional details about this report..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              className="resize-none"
            />
          </div>

          <div className="space-y-2">
            <Label>Upload Files *</Label>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <Upload className="mx-auto mb-3 text-muted-foreground" size={40} />
                <p className="text-sm text-muted-foreground mb-1">
                  Click to upload images, PDFs, or documents
                </p>
                <p className="text-xs text-muted-foreground">
                  Supported formats: JPG, PNG, PDF, DOC, DOCX
                </p>
              </label>
            </div>

            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-medium">{files.length} file(s) selected</p>
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {file.type.startsWith("image/") ? (
                        <ImageIcon size={20} className="text-primary" />
                      ) : (
                        <FileText size={20} className="text-primary" />
                      )}
                      <div className="text-left">
                        <p className="text-sm font-medium truncate max-w-[250px]">{file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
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

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? "Uploading..." : "Submit Report"}
          </Button>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default AuthorityUploadReport;
