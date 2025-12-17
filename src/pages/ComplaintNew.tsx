import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import SectionLoader from "@/components/SectionLoader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { MessageSquare, Upload, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ComplaintSuccessModal from "@/components/ComplaintSuccessModal";

const ComplaintNew = () => {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [complaintId, setComplaintId] = useState<string>("");
  const [budgets, setBudgets] = useState<any[]>([]);
  const [loadingBudgets, setLoadingBudgets] = useState(true);
  const [formData, setFormData] = useState({
    title: "",
    department: "",
    description: "",
    priority: "",
    budget_id: "",
    anonymous: false,
  });

  useEffect(() => {
    fetchPublishedBudgets();
  }, []);

  const fetchPublishedBudgets = async () => {
    try {
      setLoadingBudgets(true);
      const { data, error } = await supabase
        .from("budgets")
        .select("id, title, department, fiscal_year, amount")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setBudgets(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load budgets",
        variant: "destructive",
      });
    } finally {
      setLoadingBudgets(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select a file smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      setFile(selectedFile);
    }
  };

  const removeFile = () => {
    setFile(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to submit a complaint",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      let documentUrl = null;

      // Upload file if selected using signed URL
      if (file) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}_${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('complaint-documents')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        // Get signed URL for private bucket
        const { data: signedUrlData, error: signedUrlError } = await supabase.storage
          .from('complaint-documents')
          .createSignedUrl(uploadData.path, 60 * 60 * 24 * 365); // 1 year expiry

        if (signedUrlError) throw signedUrlError;

        documentUrl = signedUrlData.signedUrl;
      }

      // Insert complaint into database
      const { data: complaintData, error: insertError } = await supabase
        .from('complaints')
        .insert({
          citizen_id: user.id,
          title: formData.title,
          department: formData.department,
          description: formData.description,
          priority: formData.priority,
          budget_id: formData.budget_id || null,
          image_url: documentUrl,
          status: 'pending',
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Store complaint ID and show success modal
      setComplaintId(complaintData?.id || "");
      setShowSuccess(true);

      // Reset form
      setFormData({
        title: "",
        department: "",
        description: "",
        priority: "",
        budget_id: "",
        anonymous: false,
      });
      setFile(null);
    } catch (error) {
      console.error("Error submitting complaint:", error);
      toast({
        title: "Submission failed",
        description: "There was an error submitting your complaint. Please try again.",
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
          message="Submitting Complaint" 
          submessage="Uploading documents and filing your complaint..."
        />
      )}
      <ComplaintSuccessModal isOpen={showSuccess} complaintId={complaintId} />
      <DashboardLayout role="citizen">
        <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-full">
            <MessageSquare className="text-primary" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">
              Submit a Complaint
            </h1>
            <p className="text-muted-foreground mt-1">
              Report budget misuse or irregularities
            </p>
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="font-serif">Complaint Details</CardTitle>
            <CardDescription>
              Please provide detailed information about the issue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Complaint Title *</Label>
                <Input
                  id="title"
                  placeholder="Brief summary of the issue"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  required
                />
              </div>

              {/* Related Budget */}
              <div className="space-y-2">
                <Label htmlFor="budget">Related Budget *</Label>
                <Select
                  value={formData.budget_id}
                  onValueChange={(value) =>
                    setFormData({ ...formData, budget_id: value })
                  }
                  required
                  disabled={loadingBudgets}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={loadingBudgets ? "Loading budgets..." : "Select a published budget"} />
                  </SelectTrigger>
                  <SelectContent>
                    {budgets.map((budget) => (
                      <SelectItem key={budget.id} value={budget.id}>
                        {budget.title} - {budget.department} ({budget.fiscal_year})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Select the budget allocation related to your complaint
                </p>
              </div>

              {/* Department */}
              <div className="space-y-2">
                <Label htmlFor="department">Related Department *</Label>
                <Select
                  value={formData.department}
                  onValueChange={(value) =>
                    setFormData({ ...formData, department: value })
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public_works">Public Works</SelectItem>
                    <SelectItem value="health">Health Services</SelectItem>
                    <SelectItem value="education">Education</SelectItem>
                    <SelectItem value="transport">Transportation</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Priority */}
              <div className="space-y-2">
                <Label htmlFor="priority">Priority Level *</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value) =>
                    setFormData({ ...formData, priority: value })
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Detailed Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Provide a detailed description of the issue, including dates, amounts, and any relevant information..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={6}
                  required
                />
              </div>

              {/* File Upload */}
              <div className="space-y-2">
                <Label htmlFor="files">Supporting Documents (Optional)</Label>
                <input
                  type="file"
                  id="files"
                  className="hidden"
                  onChange={handleFileChange}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                />
                <label
                  htmlFor="files"
                  className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer block"
                >
                  <Upload className="mx-auto text-muted-foreground mb-2" size={32} />
                  <p className="text-sm text-muted-foreground">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, images, or documents (max 10MB)
                  </p>
                </label>
                
                {file && (
                  <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-2">
                      <Upload size={16} />
                      <span className="text-sm">{file.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(file.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeFile}
                    >
                      <X size={16} />
                    </Button>
                  </div>
                )}
              </div>

              {/* Anonymous */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="anonymous"
                  checked={formData.anonymous}
                  onChange={(e) =>
                    setFormData({ ...formData, anonymous: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-border"
                />
                <Label htmlFor="anonymous" className="font-normal cursor-pointer">
                  Submit anonymously (your identity will be protected)
                </Label>
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-4">
                <Button type="submit" className="flex-1" disabled={submitting}>
                  {submitting ? "Submitting..." : "Submit Complaint"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex-1"
                  disabled={submitting}
                >
                  Save as Draft
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
    </>
  );
};

export default ComplaintNew;
