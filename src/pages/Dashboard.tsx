import { useState, useEffect } from "react";
import { FileText, MessageSquare, CheckCircle, AlertCircle, Users, Star, TrendingUp } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import DashboardCard from "@/components/DashboardCard";
import DataTable from "@/components/DataTable";
import CitizenHero from "@/components/CitizenHero";
import ParallaxBanner from "@/components/ParallaxBanner";
import RoadDataCoimbatore from "@/components/RoadDataCoimbatore";
import BudgetUpdatesRSS from "@/components/BudgetUpdatesRSS";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";

interface Complaint {
  id: string;
  title: string;
  status: string;
  created_at: string;
  department: string;
  description: string;
}

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [budgetsCount, setBudgetsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchComplaints();
      fetchBudgetsCount();

      // Set up realtime subscription
      const channel = supabase
        .channel("citizen-complaints-realtime")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "complaints",
            filter: `citizen_id=eq.${user.id}`,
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
    }
  }, [user]);

  const fetchComplaints = async () => {
    if (!user) return;
    
    setLoading(true);
    const { data, error } = await supabase
      .from("complaints")
      .select("*")
      .eq("citizen_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching complaints:", error);
    } else if (data) {
      setComplaints(data);
    }
    setLoading(false);
  };

  const fetchBudgetsCount = async () => {
    const { count } = await supabase
      .from("budgets")
      .select("*", { count: "exact", head: true });
    if (count) setBudgetsCount(count);
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-500/10 text-yellow-700 border-yellow-300",
    in_progress: "bg-blue-500/10 text-blue-700 border-blue-300",
    work_started: "bg-purple-500/10 text-purple-700 border-purple-300",
    completed: "bg-green-500/10 text-green-700 border-green-300",
    rejected: "bg-red-500/10 text-red-700 border-red-300",
  };

  const columns = [
    {
      key: "id",
      label: "ID",
      render: (item: Complaint) => (
        <span className="font-mono text-sm">{item.id.slice(0, 8)}</span>
      ),
    },
    {
      key: "title",
      label: "Title",
      className: "font-medium",
    },
    {
      key: "status",
      label: "Status",
      render: (item: Complaint) => (
        <Badge className={statusColors[item.status] || ""} variant="outline">
          {item.status.replace("_", " ").toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "created_at",
      label: "Date",
      render: (item: Complaint) => (
        <span className="text-muted-foreground">
          {format(new Date(item.created_at), "yyyy-MM-dd")}
        </span>
      ),
    },
  ];

  const resolvedCount = complaints.filter((c) => c.status === "completed").length;
  const pendingCount = complaints.filter((c) => c.status === "pending").length;

  return (
    <DashboardLayout role="citizen">
      <div className="space-y-8">
        {/* Hero Section */}
        <CitizenHero />

        {/* Quick Actions Grid */}
        <div>
          <h2 className="text-2xl font-serif font-bold mb-6 animate-fade-in">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <DashboardCard
              title="View Budget Data"
              description="Browse and analyze public budget allocations"
              icon={FileText}
              actionLabel="Browse Budgets"
              actionLink="/budgets"
              className="animate-fade-in"
            />
            <DashboardCard
              title="Budget Updates"
              description="Real-time government budget press releases"
              icon={TrendingUp}
              actionLabel="View Updates"
              actionLink="/budget-updates"
              className="animate-fade-in"
            />
            <DashboardCard
              title="File Complaint"
              description="Report budget misuse or corruption concerns"
              icon={MessageSquare}
              actionLabel="New Complaint"
              actionLink="/complaint/new"
              className="animate-fade-in"
            />
            <DashboardCard
              title="Check Status"
              description="Track your complaint progress and updates"
              icon={TrendingUp}
              actionLabel="View Status"
              actionLink="/complaint/status"
              className="animate-fade-in"
            />
            <DashboardCard
              title="Create Groups"
              description="Collaborate with other citizens"
              icon={Users}
              actionLabel="Manage Groups"
              actionLink="/groups"
              className="animate-fade-in"
            />
            <DashboardCard
              title="Give Suggestions"
              description="Provide feedback to improve transparency"
              icon={Star}
              actionLabel="Submit Ideas"
              actionLink="/suggestions"
              className="animate-fade-in"
            />
            <DashboardCard
              title="Browse Complaints"
              description="View public complaints and discussions"
              icon={CheckCircle}
              actionLabel="Explore"
              actionLink="/complaints/browse"
              className="animate-fade-in"
            />
          </div>
        </div>

        {/* Parallax Separator */}
        <ParallaxBanner />

        {/* Budget Updates RSS Feed - with link to full page */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-serif font-bold">Latest Budget Updates</h2>
            <Button 
              variant="outline"
              onClick={() => navigate('/budget-updates')}
              className="gap-2"
            >
              View All Updates
              <TrendingUp size={16} />
            </Button>
          </div>
          <BudgetUpdatesRSS />
        </div>

        {/* Road Data for Coimbatore */}
        <RoadDataCoimbatore />

        {/* Stats Grid */}
        <div>
          <h2 className="text-2xl font-serif font-bold mb-6">Your Statistics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <DashboardCard
              title="Total Budgets"
              value={budgetsCount}
              icon={FileText}
              trend={{ value: budgetsCount, label: "available" }}
            />
            <DashboardCard
              title="My Complaints"
              value={complaints.length}
              icon={MessageSquare}
            />
            <DashboardCard
              title="Resolved"
              value={resolvedCount}
              icon={CheckCircle}
              trend={{ value: resolvedCount, label: "completed" }}
            />
            <DashboardCard
              title="Pending"
              value={pendingCount}
              icon={AlertCircle}
              trend={{ value: pendingCount, label: "awaiting action" }}
            />
          </div>
        </div>

        {/* Recent Complaints Activity */}
        <div className="space-y-4">
          <h2 className="text-2xl font-serif font-bold text-foreground">
            Recent Activity
          </h2>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground mt-2">Loading activity...</p>
            </div>
          ) : complaints.length === 0 ? (
            <div className="text-center py-12 bg-card border border-border rounded-lg">
              <MessageSquare size={48} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No recent activity</p>
              <p className="text-sm text-muted-foreground mt-2">
                File your first complaint to see activity here
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {complaints.slice(0, 3).map((complaint) => (
                <div
                  key={complaint.id}
                  className="p-4 bg-card border border-border rounded-lg hover:shadow-md transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-primary/10 rounded-full">
                      {complaint.status === "completed" ? (
                        <CheckCircle className="text-primary" size={20} />
                      ) : complaint.status === "pending" ? (
                        <AlertCircle className="text-primary" size={20} />
                      ) : (
                        <MessageSquare className="text-primary" size={20} />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">
                        {complaint.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {complaint.description.slice(0, 100)}...
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <Badge className={statusColors[complaint.status] || ""} variant="outline">
                          {complaint.status.replace("_", " ").toUpperCase()}
                        </Badge>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(complaint.created_at), "MMM dd, yyyy")}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Complaints */}
        <div className="space-y-4">
          <h2 className="text-2xl font-serif font-bold text-foreground">
            My Complaints
          </h2>
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="text-muted-foreground mt-2">Loading complaints...</p>
            </div>
          ) : complaints.length === 0 ? (
            <div className="text-center py-12 bg-card border border-border rounded-lg">
              <MessageSquare size={48} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">You haven't filed any complaints yet</p>
            </div>
          ) : (
            <DataTable
              data={complaints.slice(0, 5)}
              columns={columns}
              onRowClick={(item) => navigate("/complaint/status")}
            />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
