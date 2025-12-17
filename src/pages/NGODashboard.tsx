import { useState, useEffect } from "react";
import { FileText, Shield, CheckCircle, BarChart3 } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import DashboardCard from "@/components/DashboardCard";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface Complaint {
  id: string;
  title: string;
  status: string;
  department: string;
  created_at: string;
  citizen_id: string;
}

interface Report {
  id: number;
  title: string;
  description: string;
  created_at: string;
  status: string;
}

const NGODashboard = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("ngo-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "complaints",
        },
        (payload) => {
          console.log("Complaint change:", payload);
          if (payload.eventType === "INSERT") {
            setComplaints((prev) => [payload.new as Complaint, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setComplaints((prev) =>
              prev.map((c) => (c.id === payload.new.id ? (payload.new as Complaint) : c))
            );
          } else if (payload.eventType === "DELETE") {
            setComplaints((prev) => prev.filter((c) => c.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: complaintsData } = await supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false });

    const { data: reportsData } = await supabase
      .from("reports")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(5);

    if (complaintsData) setComplaints(complaintsData);
    if (reportsData) setReports(reportsData);
    setLoading(false);
  };

  const verifiedComplaints = complaints.filter((c) => c.status === "completed").length;
  const [budgetsCount, setBudgetsCount] = useState(0);

  useEffect(() => {
    const fetchBudgetsCount = async () => {
      const { count } = await supabase
        .from("budgets")
        .select("*", { count: "exact", head: true });
      if (count) setBudgetsCount(count);
    };
    fetchBudgetsCount();
  }, []);

  if (loading) {
    return (
      <DashboardLayout role="ngo">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground mt-4">Loading dashboard...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="ngo">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">NGO Dashboard</h1>
          <p className="text-muted-foreground mt-2">Monitor transparency and verify compliance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard
            title="Total Budgets"
            value={budgetsCount}
            icon={FileText}
          />
          <DashboardCard
            title="Total Complaints"
            value={complaints.length}
            icon={BarChart3}
          />
          <DashboardCard
            title="Published Reports"
            value={reports.length}
            icon={FileText}
            trend={{ value: reports.length, label: "total" }}
          />
          <DashboardCard
            title="Verified (Completed)"
            value={verifiedComplaints}
            icon={CheckCircle}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 bg-card border border-border rounded-lg">
            <h3 className="text-xl font-serif font-bold mb-4">Recent Reports</h3>
            {reports.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No published reports yet</p>
            ) : (
              <div className="space-y-3">
                {reports.map((report) => (
                  <div key={report.id} className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-foreground">{report.title}</p>
                        <p className="text-sm text-muted-foreground mt-1">{report.description}</p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(report.created_at), "MMM dd")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 bg-card border border-border rounded-lg">
            <h3 className="text-xl font-serif font-bold mb-4">Recent Complaints</h3>
            {complaints.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No complaints yet</p>
            ) : (
              <div className="space-y-3">
                {complaints.slice(0, 5).map((complaint) => (
                  <div key={complaint.id} className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{complaint.title}</p>
                        <p className="text-sm text-muted-foreground mt-1 capitalize">
                          {complaint.department.replace("_", " ")} • {complaint.status.replace("_", " ")}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(complaint.created_at), "MMM dd")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default NGODashboard;
