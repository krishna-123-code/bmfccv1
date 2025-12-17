import DashboardLayout from "@/components/DashboardLayout";
import DataTable from "@/components/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Tables } from "@/integrations/supabase/types";

type Profile = Tables<"profiles">;

const AdminNGOs = () => {
  const navigate = useNavigate();
  const [ngos, setNgos] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchNGOs();
  }, []);

  const filteredNGOs = useMemo(() => {
    if (!searchTerm) return ngos;

    const term = searchTerm.toLowerCase();
    return ngos.filter(
      (ngo) =>
        ngo.full_name?.toLowerCase().includes(term) ||
        ngo.email?.toLowerCase().includes(term) ||
        ngo.mobile?.toLowerCase().includes(term) ||
        ngo.address?.toLowerCase().includes(term)
    );
  }, [ngos, searchTerm]);

  const fetchNGOs = async () => {
    try {
      // Get all users with NGO role
      const { data: ngoRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "ngo")
        .eq("is_approved", true);

      if (rolesError) throw rolesError;

      const ngoIds = ngoRoles?.map((r) => r.user_id) || [];

      if (ngoIds.length === 0) {
        setNgos([]);
        setLoading(false);
        return;
      }

      // Fetch profiles for NGOs
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .in("id", ngoIds);

      if (profilesError) throw profilesError;

      setNgos(profiles || []);
    } catch (error) {
      console.error("Error fetching NGOs:", error);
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
      key: "address",
      label: "Address",
      className: "text-muted-foreground hidden xl:table-cell",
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
              <h1 className="text-3xl font-serif font-bold text-foreground">NGO Organizations</h1>
              <p className="text-muted-foreground mt-1">Manage NGO organizations and monitor activities</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="relative sm:w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Search by name, email, phone, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={() => navigate("/admin/create-ngo")} className="w-full sm:w-auto whitespace-nowrap">
              <Plus size={16} className="mr-2" />
              Add NGO
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg">
            <p className="text-xs sm:text-sm text-muted-foreground">Total NGOs</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">{ngos.length}</p>
          </div>
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg">
            <p className="text-xs sm:text-sm text-muted-foreground">Filtered Results</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">{filteredNGOs.length}</p>
          </div>
          <div className="p-4 sm:p-5 bg-card border border-border rounded-lg sm:col-span-2 lg:col-span-1">
            <p className="text-xs sm:text-sm text-muted-foreground">Active NGOs</p>
            <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">{ngos.length}</p>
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
            data={filteredNGOs} 
            columns={columns}
            emptyMessage={searchTerm ? "No NGOs found matching your search" : "No NGOs yet"}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminNGOs;
