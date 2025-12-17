import DashboardLayout from "@/components/DashboardLayout";
import DataTable from "@/components/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Tables } from "@/integrations/supabase/types";

type Profile = Tables<"profiles"> & {
  complaintsCount?: number;
};

const AdminCitizens = () => {
  const navigate = useNavigate();
  const [citizens, setCitizens] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState<string>("all");

  useEffect(() => {
    fetchCitizens();
  }, []);

  const filteredCitizens = useMemo(() => {
    let filtered = [...citizens];

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (citizen) =>
          citizen.full_name?.toLowerCase().includes(term) ||
          citizen.email?.toLowerCase().includes(term) ||
          citizen.mobile?.toLowerCase().includes(term)
      );
    }

    // Date filter
    if (dateFilter !== "all") {
      const now = new Date();
      const filterDate = new Date();
      
      if (dateFilter === "month") {
        filterDate.setMonth(now.getMonth() - 1);
      } else if (dateFilter === "3months") {
        filterDate.setMonth(now.getMonth() - 3);
      }

      filtered = filtered.filter(
        (citizen) => new Date(citizen.created_at) >= filterDate
      );
    }

    return filtered;
  }, [citizens, searchTerm, dateFilter]);

  const fetchCitizens = async () => {
    try {
      // Get all users with citizen role
      const { data: citizenRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "citizen")
        .eq("is_approved", true);

      if (rolesError) throw rolesError;

      const citizenIds = citizenRoles?.map((r) => r.user_id) || [];

      if (citizenIds.length === 0) {
        setCitizens([]);
        setLoading(false);
        return;
      }

      // Fetch profiles for citizens only
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("id", citizenIds)
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch complaint counts for each citizen
      const profilesWithCounts = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { count } = await supabase
            .from("complaints")
            .select("*", { count: "exact", head: true })
            .eq("citizen_id", profile.id);

          return { ...profile, complaintsCount: count || 0 };
        })
      );

      setCitizens(profilesWithCounts);
    } catch (error) {
      console.error("Error fetching citizens:", error);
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
      key: "complaintsCount",
      label: "Complaints",
      render: (item: Profile) => (
        <span className="font-semibold">{item.complaintsCount || 0}</span>
      ),
    },
    {
      key: "created_at",
      label: "Joined",
      className: "text-muted-foreground hidden sm:table-cell",
      render: (item: Profile) => new Date(item.created_at).toLocaleDateString('en-IN'),
    },
  ];

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <Users className="text-primary" size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-foreground">Citizens</h1>
              <p className="text-muted-foreground mt-1">Manage registered citizens</p>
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
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Time period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="3months">Last 3 Months</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg">
            <p className="text-xs sm:text-sm text-muted-foreground">Total Citizens</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">{citizens.length}</p>
          </div>
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg">
            <p className="text-xs sm:text-sm text-muted-foreground">Filtered Results</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">{filteredCitizens.length}</p>
          </div>
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg sm:col-span-2 lg:col-span-1">
            <p className="text-xs sm:text-sm text-muted-foreground">Total Complaints</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">
              {citizens.reduce((sum, c) => sum + (c.complaintsCount || 0), 0)}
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
            data={filteredCitizens} 
            columns={columns}
            emptyMessage={searchTerm || dateFilter !== "all" ? "No citizens found matching your filters" : "No citizens yet"}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminCitizens;
