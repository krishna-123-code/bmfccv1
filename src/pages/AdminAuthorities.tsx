import DashboardLayout from "@/components/DashboardLayout";
import DataTable from "@/components/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Shield, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Tables } from "@/integrations/supabase/types";

type Profile = Tables<"profiles"> & {
  assignedCount?: number;
  resolvedCount?: number;
};

const AdminAuthorities = () => {
  const navigate = useNavigate();
  const [authorities, setAuthorities] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [workloadFilter, setWorkloadFilter] = useState<string>("all");

  useEffect(() => {
    fetchAuthorities();
  }, []);

  const filteredAuthorities = useMemo(() => {
    let filtered = [...authorities];

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (auth) =>
          auth.full_name?.toLowerCase().includes(term) ||
          auth.email?.toLowerCase().includes(term) ||
          auth.mobile?.toLowerCase().includes(term)
      );
    }

    // Workload filter
    if (workloadFilter !== "all") {
      filtered = filtered.filter((auth) => {
        const count = auth.assignedCount || 0;
        if (workloadFilter === "low") return count <= 5;
        if (workloadFilter === "medium") return count > 5 && count <= 10;
        if (workloadFilter === "high") return count > 10;
        return true;
      });
    }

    return filtered;
  }, [authorities, searchTerm, workloadFilter]);

  const fetchAuthorities = async () => {
    try {
      // Get all users with authority role
      const { data: authorityRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "authority")
        .eq("is_approved", true);

      if (rolesError) throw rolesError;

      const authorityIds = authorityRoles?.map((r) => r.user_id) || [];

      if (authorityIds.length === 0) {
        setAuthorities([]);
        setLoading(false);
        return;
      }

      // Fetch profiles for authorities
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("id", authorityIds);

      if (profilesError) throw profilesError;

      // Fetch complaint counts for each authority
      const authoritiesWithCounts = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { count: assignedCount } = await supabase
            .from("complaints")
            .select("*", { count: "exact", head: true })
            .eq("assigned_authority_id", profile.id);

          const { count: resolvedCount } = await supabase
            .from("complaints")
            .select("*", { count: "exact", head: true })
            .eq("assigned_authority_id", profile.id)
            .eq("status", "resolved");

          return {
            ...profile,
            assignedCount: assignedCount || 0,
            resolvedCount: resolvedCount || 0,
          };
        })
      );

      setAuthorities(authoritiesWithCounts);
    } catch (error) {
      console.error("Error fetching authorities:", error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: "full_name",
      label: "Name",
      className: "font-medium",
    },
    {
      key: "email",
      label: "Email",
      className: "text-muted-foreground hidden md:table-cell",
    },
    {
      key: "mobile",
      label: "Phone",
      className: "text-muted-foreground hidden lg:table-cell",
    },
    {
      key: "assignedCount",
      label: "Assigned",
      render: (item: Profile) => (
        <span className="font-semibold">{item.assignedCount || 0}</span>
      ),
    },
    {
      key: "resolvedCount",
      label: "Resolved",
      render: (item: Profile) => (
        <span className="font-semibold text-green-600">{item.resolvedCount || 0}</span>
      ),
    },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <Shield className="text-primary" size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-foreground">Authority Officers</h1>
              <p className="text-muted-foreground mt-1">Manage authority officers and assignments</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="relative sm:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Search by name, email, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={workloadFilter} onValueChange={setWorkloadFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Workload" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Officers</SelectItem>
                <SelectItem value="low">Low (0-5)</SelectItem>
                <SelectItem value="medium">Medium (6-10)</SelectItem>
                <SelectItem value="high">High (10+)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={() => navigate("/admin/create-authority")} className="w-full sm:w-auto">
            <Plus size={16} className="mr-2" />
            Add Officer
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg">
            <p className="text-xs sm:text-sm text-muted-foreground">Total Officers</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">{authorities.length}</p>
          </div>
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg">
            <p className="text-xs sm:text-sm text-muted-foreground">Active Assignments</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">
              {authorities.reduce((sum, a) => sum + (a.assignedCount || 0), 0)}
            </p>
          </div>
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg sm:col-span-2 lg:col-span-1">
            <p className="text-xs sm:text-sm text-muted-foreground">Total Resolved</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">
              {authorities.reduce((sum, a) => sum + (a.resolvedCount || 0), 0)}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <DataTable 
            data={filteredAuthorities} 
            columns={columns}
            emptyMessage={searchTerm || workloadFilter !== "all" ? "No officers found matching your filters" : "No officers yet"}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminAuthorities;
