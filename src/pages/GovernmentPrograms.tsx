import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Search, 
  ExternalLink, 
  IndianRupee, 
  Users, 
  Building2, 
  TrendingUp,
  Filter,
  RefreshCw,
  ArrowUpDown
} from "lucide-react";

interface Scheme {
  id: string;
  scheme_name: string;
  ministry: string;
  description: string;
  allocation_current: number;
  allocation_previous: number | null;
  beneficiaries: string | null;
  category: string | null;
  fiscal_year: string;
  official_url: string | null;
}

const CATEGORIES = [
  "All Categories",
  "Agriculture",
  "Healthcare",
  "Housing",
  "Employment",
  "Energy",
  "Finance",
  "Education",
  "Women & Child",
  "Social Security",
  "Entrepreneurship",
  "Food Security",
];

const SORT_OPTIONS = [
  { value: "allocation_desc", label: "Budget: High to Low" },
  { value: "allocation_asc", label: "Budget: Low to High" },
  { value: "name_asc", label: "Name: A to Z" },
  { value: "name_desc", label: "Name: Z to A" },
  { value: "growth_desc", label: "Growth: High to Low" },
];

const GovernmentPrograms = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [sortBy, setSortBy] = useState("allocation_desc");

  // Fetch schemes from edge function
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["government-schemes"],
    queryFn: async () => {
      // First try edge function to populate/refresh data
      const { data: edgeData, error: edgeError } = await supabase.functions.invoke(
        "fetch-government-schemes"
      );

      if (edgeError) {
        console.error("Edge function error:", edgeError);
      }

      // Then fetch from database
      const { data: schemes, error } = await supabase
        .from("government_schemes")
        .select("*")
        .order("allocation_current", { ascending: false });

      if (error) throw error;
      return schemes as Scheme[];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Filter and sort schemes
  const filteredSchemes = useMemo(() => {
    if (!data) return [];

    let filtered = data.filter((scheme) => {
      const matchesSearch =
        searchQuery === "" ||
        scheme.scheme_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        scheme.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        scheme.ministry.toLowerCase().includes(searchQuery.toLowerCase()) ||
        scheme.beneficiaries?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        categoryFilter === "All Categories" || scheme.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });

    // Sort schemes
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "allocation_desc":
          return (b.allocation_current || 0) - (a.allocation_current || 0);
        case "allocation_asc":
          return (a.allocation_current || 0) - (b.allocation_current || 0);
        case "name_asc":
          return a.scheme_name.localeCompare(b.scheme_name);
        case "name_desc":
          return b.scheme_name.localeCompare(a.scheme_name);
        case "growth_desc":
          const growthA = a.allocation_previous ? ((a.allocation_current - a.allocation_previous) / a.allocation_previous) : 0;
          const growthB = b.allocation_previous ? ((b.allocation_current - b.allocation_previous) / b.allocation_previous) : 0;
          return growthB - growthA;
        default:
          return 0;
      }
    });

    return filtered;
  }, [data, searchQuery, categoryFilter, sortBy]);

  // Stats
  const stats = useMemo(() => {
    if (!data) return { totalSchemes: 0, totalAllocation: 0, categories: 0 };
    
    const uniqueCategories = new Set(data.map(s => s.category).filter(Boolean));
    const totalAllocation = data.reduce((sum, s) => sum + (s.allocation_current || 0), 0);
    
    return {
      totalSchemes: data.length,
      totalAllocation,
      categories: uniqueCategories.size,
    };
  }, [data]);

  const formatCurrency = (amount: number) => {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(1)}L Cr`;
    } else if (amount >= 1000) {
      return `₹${(amount / 1000).toFixed(1)}K Cr`;
    }
    return `₹${amount} Cr`;
  };

  const getGrowthPercent = (current: number, previous: number | null) => {
    if (!previous || previous === 0) return null;
    return ((current - previous) / previous * 100).toFixed(1);
  };

  const getCategoryColor = (category: string | null) => {
    const colors: Record<string, string> = {
      Agriculture: "bg-green-500/10 text-green-600",
      Healthcare: "bg-red-500/10 text-red-600",
      Housing: "bg-blue-500/10 text-blue-600",
      Employment: "bg-purple-500/10 text-purple-600",
      Energy: "bg-yellow-500/10 text-yellow-600",
      Finance: "bg-emerald-500/10 text-emerald-600",
      Education: "bg-indigo-500/10 text-indigo-600",
      "Women & Child": "bg-pink-500/10 text-pink-600",
      "Social Security": "bg-orange-500/10 text-orange-600",
      Entrepreneurship: "bg-cyan-500/10 text-cyan-600",
      "Food Security": "bg-amber-500/10 text-amber-600",
    };
    return colors[category || ""] || "bg-muted text-muted-foreground";
  };

  return (
    <DashboardLayout role="citizen">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Government Programs</h1>
            <p className="text-muted-foreground mt-1">
              Explore welfare schemes and programs available for citizens
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => refetch()} 
            disabled={isFetching}
            className="gap-2"
          >
            <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
            Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.totalSchemes}</p>
                  <p className="text-sm text-muted-foreground">Total Schemes</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-500/10 rounded-lg">
                  <IndianRupee className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {formatCurrency(stats.totalAllocation)}
                  </p>
                  <p className="text-sm text-muted-foreground">Total Allocation (2024-25)</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <Filter className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.categories}</p>
                  <p className="text-sm text-muted-foreground">Categories</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  placeholder="Search schemes by name, ministry, or beneficiaries..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <Filter size={16} className="mr-2" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <ArrowUpDown size={16} className="mr-2" />
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Schemes List */}

        {/* Schemes List */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredSchemes.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Building2 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Schemes Found</h3>
              <p className="text-muted-foreground">
                {searchQuery || categoryFilter !== "All Categories"
                  ? "Try adjusting your search or filters"
                  : "No government schemes available at the moment"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Showing {filteredSchemes.length} of {data?.length} schemes
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredSchemes.map((scheme) => {
                const growth = getGrowthPercent(scheme.allocation_current, scheme.allocation_previous);
                
                return (
                  <Card key={scheme.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle className="text-lg leading-tight">
                            {scheme.scheme_name}
                          </CardTitle>
                          <CardDescription className="mt-1">
                            {scheme.ministry}
                          </CardDescription>
                        </div>
                        {scheme.category && (
                          <Badge className={getCategoryColor(scheme.category)}>
                            {scheme.category}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {scheme.description}
                      </p>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <IndianRupee size={12} />
                            Budget Allocation
                          </p>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-foreground">
                              {formatCurrency(scheme.allocation_current)}
                            </p>
                            {growth && Number(growth) > 0 && (
                              <Badge className="bg-green-500/10 text-green-600 text-xs">
                                <TrendingUp size={10} className="mr-1" />
                                +{growth}%
                              </Badge>
                            )}
                          </div>
                        </div>
                        {scheme.beneficiaries && (
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Users size={12} />
                              Beneficiaries
                            </p>
                            <p className="font-medium text-sm text-foreground">
                              {scheme.beneficiaries}
                            </p>
                          </div>
                        )}
                      </div>

                      {scheme.official_url && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                          onClick={() => window.open(scheme.official_url!, '_blank')}
                        >
                          <ExternalLink size={14} className="mr-2" />
                          Visit Official Website
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default GovernmentPrograms;
