import DashboardLayout from "@/components/DashboardLayout";
import { MessageSquare } from "lucide-react";
import ComplaintTable, { Complaint } from "@/components/authority/ComplaintTable";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Tables } from "@/integrations/supabase/types";

type ComplaintRow = Tables<"complaints">;

const AuthorityComplaints = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchComplaints();

    // Set up real-time subscription
    const channel = supabase
      .channel('authority-complaints')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'complaints',
        },
        (payload) => {
          console.log('Complaint change received:', payload);
          fetchComplaints();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchComplaints = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("complaints")
        .select("*")
        .eq("assigned_authority_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const formattedComplaints: Complaint[] = (data || []).map((c: ComplaintRow) => ({
        id: c.id,
        citizenName: "Citizen",
        title: c.title,
        department: c.department,
        description: c.description,
        dateAssigned: c.assigned_at || c.created_at,
        status: c.status as "pending" | "in_progress" | "resolved",
        priority: (c.priority || "medium") as "low" | "medium" | "high",
      }));

      setComplaints(formattedComplaints);
    } catch (error) {
      console.error("Error fetching complaints:", error);
    } finally {
      setLoading(false);
    }
  };

  const assignedToMe = complaints;

  return (
    <DashboardLayout role="authority">
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-full">
            <MessageSquare className="text-primary" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Assigned Complaints</h1>
            <p className="text-muted-foreground mt-1">Review and manage your assigned cases</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
            <p className="text-sm text-muted-foreground">Total Assigned</p>
            <p className="text-2xl font-bold text-foreground mt-1">{assignedToMe.length}</p>
          </div>
          <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
            <p className="text-sm text-muted-foreground">High Priority</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {assignedToMe.filter((c) => c.priority === "high").length}
            </p>
          </div>
          <div className="p-4 bg-card border border-border rounded-lg shadow-sm">
            <p className="text-sm text-muted-foreground">Resolved</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {assignedToMe.filter((c) => c.status === "resolved").length}
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          ) : (
            <ComplaintTable complaints={assignedToMe} />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AuthorityComplaints;
