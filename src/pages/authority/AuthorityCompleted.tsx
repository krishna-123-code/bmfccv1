import DashboardLayout from "@/components/DashboardLayout";
import { CheckCircle } from "lucide-react";
import ComplaintTable, { Complaint } from "@/components/authority/ComplaintTable";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { Tables } from "@/integrations/supabase/types";

type ComplaintRow = Tables<"complaints">;

const AuthorityCompleted = () => {
  const [completedComplaints, setCompletedComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCompletedComplaints();

    // Set up real-time subscription
    const channel = supabase
      .channel('authority-completed-complaints')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'complaints',
        },
        (payload) => {
          console.log('Complaint change received:', payload);
          fetchCompletedComplaints();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchCompletedComplaints = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("complaints")
        .select("*")
        .eq("assigned_authority_id", user.id)
        .eq("status", "completed")
        .order("resolved_at", { ascending: false });

      if (error) throw error;

      const formattedComplaints: Complaint[] = (data || []).map((c: ComplaintRow) => ({
        id: c.id,
        citizenName: "Citizen",
        title: c.title,
        department: c.department,
        description: c.description,
        dateAssigned: c.resolved_at || c.updated_at,
        status: "resolved",
        priority: (c.priority || "medium") as "low" | "medium" | "high",
      }));

      setCompletedComplaints(formattedComplaints);
    } catch (error) {
      console.error("Error fetching completed complaints:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout role="authority">
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-[hsl(var(--status-completed))]/10 rounded-full">
            <CheckCircle className="text-[hsl(var(--status-completed))]" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Completed Complaints</h1>
            <p className="text-muted-foreground mt-1">
              View all successfully resolved cases
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-card border border-border rounded-lg">
            <p className="text-sm text-muted-foreground">Total Completed</p>
            <p className="text-2xl font-bold text-foreground mt-1">{completedComplaints.length}</p>
          </div>
          <div className="p-4 bg-card border border-border rounded-lg">
            <p className="text-sm text-muted-foreground">This Month</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {completedComplaints.filter((c) => new Date(c.dateAssigned).getMonth() === new Date().getMonth()).length}
            </p>
          </div>
          <div className="p-4 bg-card border border-border rounded-lg">
            <p className="text-sm text-muted-foreground">Avg. Resolution Time</p>
            <p className="text-2xl font-bold text-foreground mt-1">3.5 days</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading...</div>
          ) : (
            <ComplaintTable complaints={completedComplaints} />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AuthorityCompleted;
