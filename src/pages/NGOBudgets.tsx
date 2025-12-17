import { useState, useEffect } from "react";
import { FileText, Download, ExternalLink } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

interface Budget {
  id: string;
  title: string;
  department: string;
  amount: number;
  fiscal_year: string;
  description: string;
  document_url: string | null;
  created_at: string;
}

const NGOBudgets = () => {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchBudgets();
    
    // Set up realtime subscription for budgets
    const channel = supabase
      .channel("ngo-budgets-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "budgets",
        },
        (payload) => {
          console.log("Budget change:", payload);
          if (payload.eventType === "INSERT") {
            setBudgets((prev) => [payload.new as Budget, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setBudgets((prev) =>
              prev.map((b) => (b.id === payload.new.id ? (payload.new as Budget) : b))
            );
          } else if (payload.eventType === "DELETE") {
            setBudgets((prev) => prev.filter((b) => b.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchBudgets = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("budgets")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching budgets:", error);
    } else if (data) {
      setBudgets(data);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <DashboardLayout role="ngo">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground mt-4">Loading budgets...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="ngo">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-full">
            <FileText className="text-primary" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Budget Monitoring</h1>
            <p className="text-muted-foreground mt-1">
              Track government budget allocations and spending
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-card border border-border rounded-lg">
            <p className="text-sm text-muted-foreground">Total Budgets</p>
            <p className="text-2xl font-bold text-foreground mt-1">{budgets.length}</p>
          </div>
          <div className="p-4 bg-card border border-border rounded-lg">
            <p className="text-sm text-muted-foreground">Total Allocated</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              ₹{budgets.reduce((sum, b) => sum + b.amount, 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="p-4 bg-card border border-border rounded-lg">
            <p className="text-sm text-muted-foreground">Departments</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {new Set(budgets.map((b) => b.department)).size}
            </p>
          </div>
        </div>

        {budgets.length === 0 ? (
          <div className="text-center py-12 bg-card border border-border rounded-lg">
            <FileText size={48} className="mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No budgets posted yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {budgets.map((budget) => (
              <div
                key={budget.id}
                className="p-6 bg-card border border-border rounded-lg hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-serif font-bold text-foreground mb-2">
                      {budget.title}
                    </h3>
                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                      <span className="capitalize">{budget.department.replace("_", " ")}</span>
                      <span>•</span>
                      <span>FY {budget.fiscal_year}</span>
                      <span>•</span>
                      <span>{format(new Date(budget.created_at), "MMM dd, yyyy")}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">
                      ₹{budget.amount.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                <p className="text-foreground mb-4">{budget.description}</p>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => navigate(`/budgets/${budget.id}`)}
                  >
                    <ExternalLink size={16} className="mr-2" />
                    View Details
                  </Button>
                  {budget.document_url && (
                    <Button
                      variant="outline"
                      onClick={() => window.open(budget.document_url!, "_blank")}
                    >
                      <Download size={16} className="mr-2" />
                      Download PDF
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default NGOBudgets;
