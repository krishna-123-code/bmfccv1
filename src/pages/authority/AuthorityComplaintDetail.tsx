import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, User, Calendar, Building, FileText } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import StatusBadge from "@/components/authority/StatusBadge";
import ActionUpdateForm from "@/components/authority/ActionUpdateForm";
import Timeline, { TimelineItem } from "@/components/authority/Timeline";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Tables } from "@/integrations/supabase/types";

type ComplaintRow = Tables<"complaints">;
type ComplaintUpdate = Tables<"complaint_updates">;

const AuthorityComplaintDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState<ComplaintRow | null>(null);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchComplaint();
    fetchUpdates();
  }, [id]);

  const fetchComplaint = async () => {
    try {
      const { data, error } = await supabase
        .from("complaints")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      setComplaint(data);
    } catch (error) {
      console.error("Error fetching complaint:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUpdates = async () => {
    try {
      const { data, error } = await supabase
        .from("complaint_updates")
        .select("*")
        .eq("complaint_id", id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Fetch profile names separately
      if (data && data.length > 0) {
        const userIds = data.map(u => u.updated_by).filter(Boolean);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", userIds);

        const profileMap = new Map(profiles?.map(p => [p.id, p.full_name]));
        
        const updatesWithNames = data.map(update => ({
          ...update,
          author_name: profileMap.get(update.updated_by || '') || 'Unknown'
        }));
        
        setUpdates(updatesWithNames as any);
      } else {
        setUpdates([]);
      }
    } catch (error) {
      console.error("Error fetching updates:", error);
    }
  };

  const handleUpdateSubmitted = () => {
    fetchComplaint();
    fetchUpdates();
  };

  if (loading) {
    return (
      <DashboardLayout role="authority">
        <div className="text-center py-12 text-muted-foreground">Loading...</div>
      </DashboardLayout>
    );
  }

  if (!complaint) {
    return (
      <DashboardLayout role="authority">
        <div className="text-center py-12">
          <h2 className="text-2xl font-serif font-bold mb-4">Complaint Not Found</h2>
          <Button onClick={() => navigate("/authority/complaints")}>
            <ArrowLeft size={16} className="mr-2" /> Back to Complaints
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const timelineItems: TimelineItem[] = updates.map((update: any) => ({
    id: update.id.toString(),
    date: new Date(update.created_at!).toLocaleDateString(),
    time: new Date(update.created_at!).toLocaleTimeString(),
    title: `Status: ${update.status || 'Update'}`,
    description: update.update_text,
    author: update.author_name || "Unknown",
    type: "authority",
  }));

  return (
    <DashboardLayout role="authority">
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate("/authority/complaints")}>
            <ArrowLeft size={18} className="mr-2" /> Back to Complaints
          </Button>
          <StatusBadge status={complaint.status as "pending" | "in_progress" | "resolved"} />
        </div>

        {/* Complaint Summary */}
        <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground font-mono">{complaint.id}</p>
              <h1 className="text-3xl font-serif font-bold mt-1">{complaint.title}</h1>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded">
                <User className="text-primary" size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Submitted By</p>
                <p className="font-medium">John Citizen</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded">
                <Building className="text-primary" size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Department</p>
                <p className="font-medium">{complaint.department}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded">
                <Calendar className="text-primary" size={20} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Date Assigned</p>
                <p className="font-medium">
                  {complaint.assigned_at 
                    ? new Date(complaint.assigned_at).toLocaleDateString() 
                    : new Date(complaint.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-border">
            <div className="flex items-start gap-2">
              <FileText className="text-muted-foreground mt-1" size={18} />
              <div>
                <h3 className="font-semibold mb-2">Citizen's Message</h3>
                <p className="text-foreground/80 leading-relaxed">
                  {complaint.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Two Column Layout for Action Form and Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Action Update Form */}
          <div>
            <ActionUpdateForm complaintId={complaint.id} onSubmit={handleUpdateSubmitted} />
          </div>

          {/* Activity Timeline */}
          <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
            <h3 className="text-xl font-serif font-bold mb-6">Activity Timeline</h3>
            {timelineItems.length > 0 ? (
              <Timeline items={timelineItems} />
            ) : (
              <p className="text-muted-foreground text-center py-8">No updates yet</p>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AuthorityComplaintDetail;
