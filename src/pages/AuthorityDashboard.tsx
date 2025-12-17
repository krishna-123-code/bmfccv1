import { MessageSquare, CheckCircle, Clock, TrendingUp, AlertCircle } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import AuthorityParallaxHero from "@/components/authority/AuthorityParallaxHero";
import heroImage from "@/assets/hero-bg.jpg";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const AuthorityDashboard = () => {
  const navigate = useNavigate();

  // Complaints will be loaded from database - placeholder data shown
  const assignedToMe: any[] = [];
  const resolved = assignedToMe.filter((c) => c.status === "resolved");
  const pending = assignedToMe.filter((c) => c.status === "pending");
  const investigating = assignedToMe.filter((c) => c.status === "under_investigation");

  return (
    <>
      <AuthorityParallaxHero
        title="Municipal Authority Dashboard"
        subtitle="Manage assigned complaints and ensure transparency"
        imageUrl={heroImage}
      />
      
      <DashboardLayout role="authority">
        <div className="space-y-8 animate-fade-in">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Dashboard Overview</h1>
            <p className="text-muted-foreground mt-2">Track and manage your assigned work</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm hover:shadow-md transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <MessageSquare className="text-primary" size={24} />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground">{assignedToMe.length}</p>
              <p className="text-sm text-muted-foreground mt-1">Assigned to Me</p>
            </div>

            <div className="bg-card border border-border rounded-xl p-6 shadow-sm hover:shadow-md transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-[hsl(var(--status-investigating))]/10 rounded-lg">
                  <Clock className="text-[hsl(var(--status-investigating))]" size={24} />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground">{investigating.length}</p>
              <p className="text-sm text-muted-foreground mt-1">Under Investigation</p>
            </div>

            <div className="bg-card border border-border rounded-xl p-6 shadow-sm hover:shadow-md transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-[hsl(var(--status-completed))]/10 rounded-lg">
                  <CheckCircle className="text-[hsl(var(--status-completed))]" size={24} />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground">{resolved.length}</p>
              <p className="text-sm text-muted-foreground mt-1">Resolved</p>
              <p className="text-xs text-[hsl(var(--status-completed))] mt-2">Data from Database</p>
            </div>

            <div className="bg-card border border-border rounded-xl p-6 shadow-sm hover:shadow-md transition-all hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-accent/10 rounded-lg">
                  <TrendingUp className="text-accent" size={24} />
                </div>
              </div>
              <p className="text-3xl font-bold text-foreground">
                {assignedToMe.length > 0 ? Math.round((resolved.length / assignedToMe.length) * 100) : 0}%
              </p>
              <p className="text-sm text-muted-foreground mt-1">Resolution Rate</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 bg-card border border-border rounded-xl shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-serif font-bold">Urgent Complaints</h3>
                <div className="p-2 bg-[hsl(var(--status-rejected))]/10 rounded">
                  <AlertCircle className="text-[hsl(var(--status-rejected))]" size={20} />
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-center text-muted-foreground py-8">No urgent complaints</p>
              </div>
            </div>

            <div className="p-6 bg-card border border-border rounded-xl shadow-sm">
              <h3 className="text-xl font-serif font-bold mb-6">Recent Activity</h3>
              <div className="space-y-3">
                <p className="text-center text-muted-foreground py-8">No recent complaints</p>
              </div>
              <Button
                variant="outline"
                className="w-full mt-4"
                onClick={() => navigate("/authority/complaints")}
              >
                View All Complaints
              </Button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </>
  );
};

export default AuthorityDashboard;
