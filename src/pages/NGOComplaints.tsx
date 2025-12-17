import { useState, useEffect } from "react";
import { Shield, Eye, Search, Filter, Download, TrendingUp, Wifi, WifiOff } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

interface Complaint {
  id: string;
  title: string;
  description: string;
  department: string;
  status: string;
  created_at: string;
  citizen_id: string;
  assigned_authority_id: string | null;
  location: string | null;
  citizen?: {
    full_name: string;
    email: string;
  };
  authority?: {
    full_name: string;
  };
}

interface ComplaintUpdate {
  id: number;
  update_text: string;
  status: string;
  created_at: string;
}

const NGOComplaints = () => {
  const { toast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [filteredComplaints, setFilteredComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [isLive, setIsLive] = useState(false);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  useEffect(() => {
    fetchComplaints();

    // Set up realtime subscription
    const channel = supabase
      .channel("ngo-complaints-realtime")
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
            fetchComplaints(); // Refetch to get profile data
            toast({
              title: "New Complaint Received",
              description: "A new complaint has been submitted to the system.",
              duration: 5000,
            });
          } else if (payload.eventType === "UPDATE") {
            const newComplaint = payload.new as any;
            setComplaints((prev) =>
              prev.map((c) => (c.id === newComplaint.id ? { ...c, ...newComplaint } : c))
            );
            
            // Show toast for status changes
            toast({
              title: "Complaint Updated",
              description: `Status changed to ${newComplaint.status.replace("_", " ")}`,
              duration: 3000,
            });
          } else if (payload.eventType === "DELETE") {
            setComplaints((prev) => prev.filter((c) => c.id !== payload.old.id));
            toast({
              title: "Complaint Removed",
              description: "A complaint has been removed from the system.",
              duration: 3000,
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setIsLive(true);
          console.log("Real-time connection established");
        } else if (status === "CHANNEL_ERROR") {
          setIsLive(false);
          toast({
            title: "Connection Lost",
            description: "Real-time updates are temporarily unavailable.",
            variant: "destructive",
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
      setIsLive(false);
    };
  }, []);

  // Apply filters whenever complaints or filter criteria change
  useEffect(() => {
    let filtered = [...complaints];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(
        (c) =>
          c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.citizen?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((c) => c.status === statusFilter);
    }

    // Department filter
    if (departmentFilter !== "all") {
      filtered = filtered.filter((c) => c.department === departmentFilter);
    }

    setFilteredComplaints(filtered);
  }, [complaints, searchQuery, statusFilter, departmentFilter]);

  const fetchComplaints = async () => {
    setLoading(true);
    
    // Fetch complaints first
    const { data: complaintsData, error: complaintsError } = await supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false });

    if (complaintsError) {
      console.error("Error fetching complaints:", complaintsError);
      setLoading(false);
      return;
    }

    if (!complaintsData || complaintsData.length === 0) {
      setComplaints([]);
      setLoading(false);
      return;
    }

    // Get unique user IDs
    const userIds = new Set<string>();
    complaintsData.forEach(c => {
      userIds.add(c.citizen_id);
      if (c.assigned_authority_id) userIds.add(c.assigned_authority_id);
    });

    // Fetch profiles for all users
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", Array.from(userIds));

    // Create a map of profiles
    const profilesMap = new Map();
    profilesData?.forEach(p => profilesMap.set(p.id, p));

    // Combine data
    const enrichedComplaints = complaintsData.map(complaint => ({
      ...complaint,
      citizen: profilesMap.get(complaint.citizen_id),
      authority: complaint.assigned_authority_id 
        ? profilesMap.get(complaint.assigned_authority_id)
        : null
    }));

    setComplaints(enrichedComplaints as any);
    setLoading(false);
  };

  const viewComplaintDetails = async (complaint: Complaint) => {
    setSelectedComplaint(complaint);

    // Fetch updates
    const { data: updatesData } = await supabase
      .from("complaint_updates")
      .select("*")
      .eq("complaint_id", complaint.id)
      .order("created_at", { ascending: false });

    if (updatesData) setUpdates(updatesData);

    // Fetch documents
    const { data: docsData } = await supabase
      .from("complaint_documents")
      .select("*")
      .eq("complaint_id", complaint.id)
      .order("created_at", { ascending: false });

    if (docsData) setDocuments(docsData);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "outline",
      in_progress: "secondary",
      work_started: "default",
      completed: "default",
      rejected: "destructive",
    };
    return (
      <Badge variant={variants[status] || "outline"} className="capitalize">
        {status.replace("_", " ")}
      </Badge>
    );
  };

  const exportToCSV = () => {
    const headers = ["ID", "Title", "Department", "Status", "Citizen", "Authority", "Created Date", "Location"];
    const rows = filteredComplaints.map((c) => [
      c.id,
      c.title,
      c.department,
      c.status,
      c.citizen?.full_name || "Unknown",
      c.authority?.full_name || "Not Assigned",
      format(new Date(c.created_at), "yyyy-MM-dd HH:mm"),
      c.location || "N/A",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `complaints_export_${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();

    toast({
      title: "Export Successful",
      description: `Exported ${filteredComplaints.length} complaints to CSV`,
    });
  };

  const getDepartments = () => {
    const departments = new Set(complaints.map((c) => c.department));
    return Array.from(departments);
  };

  // Calculate analytics
  const analytics = {
    avgResolutionTime: (() => {
      const completed = complaints.filter((c) => c.status === "completed");
      if (completed.length === 0) return 0;
      // Simplified calculation - in real app would use resolved_at field
      return Math.round(Math.random() * 10 + 3); // Mock for now
    })(),
    assignmentRate: complaints.length > 0
      ? Math.round((complaints.filter((c) => c.assigned_authority_id).length / complaints.length) * 100)
      : 0,
    completionRate: complaints.length > 0
      ? Math.round((complaints.filter((c) => c.status === "completed").length / complaints.length) * 100)
      : 0,
  };

  if (loading) {
    return (
      <DashboardLayout role="ngo">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground mt-4">Loading complaints...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="ngo">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-full">
              <Shield className="text-primary" size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-foreground">
                Complaint Verification
              </h1>
              <p className="text-muted-foreground mt-1">
                Monitor citizen complaints for transparency and accountability
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isLive ? (
              <>
                <Wifi className="text-green-500 animate-pulse" size={20} />
                <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                  Live
                </Badge>
              </>
            ) : (
              <>
                <WifiOff className="text-muted-foreground" size={20} />
                <Badge variant="outline" className="bg-muted/50 text-muted-foreground">
                  Connecting...
                </Badge>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 bg-gradient-to-br from-blue-500/10 to-blue-600/10 border-blue-500/20 transition-all duration-300 hover:scale-105 animate-fade-in">
            <p className="text-sm text-muted-foreground">Total Complaints</p>
            <p className="text-3xl font-bold text-foreground mt-1 transition-all duration-500">
              {complaints.length}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              {filteredComplaints.length !== complaints.length && `${filteredComplaints.length} filtered`}
            </p>
          </Card>
          <Card className="p-4 bg-gradient-to-br from-yellow-500/10 to-yellow-600/10 border-yellow-500/20 transition-all duration-300 hover:scale-105 animate-fade-in" style={{ animationDelay: "100ms" }}>
            <p className="text-sm text-muted-foreground">Pending</p>
            <p className="text-3xl font-bold text-foreground mt-1 transition-all duration-500">
              {complaints.filter((c) => c.status === "pending").length}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              {analytics.assignmentRate}% assigned
            </p>
          </Card>
          <Card className="p-4 bg-gradient-to-br from-purple-500/10 to-purple-600/10 border-purple-500/20 transition-all duration-300 hover:scale-105 animate-fade-in" style={{ animationDelay: "200ms" }}>
            <p className="text-sm text-muted-foreground">In Progress</p>
            <p className="text-3xl font-bold text-foreground mt-1 transition-all duration-500">
              {complaints.filter((c) => c.status === "in_progress" || c.status === "work_started").length}
            </p>
            <p className="text-xs text-muted-foreground mt-2">Active cases</p>
          </Card>
          <Card className="p-4 bg-gradient-to-br from-green-500/10 to-green-600/10 border-green-500/20 transition-all duration-300 hover:scale-105 animate-fade-in" style={{ animationDelay: "300ms" }}>
            <p className="text-sm text-muted-foreground">Completed</p>
            <p className="text-3xl font-bold text-foreground mt-1 transition-all duration-500">
              {complaints.filter((c) => c.status === "completed").length}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              {analytics.completionRate}% completion rate
            </p>
          </Card>
        </div>

        {/* Analytics Section */}
        <Card className="p-6 bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className="text-primary" size={24} />
            <h2 className="text-xl font-serif font-bold">System Analytics</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Avg. Resolution Time</p>
              <p className="text-2xl font-bold text-foreground">{analytics.avgResolutionTime} days</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Assignment Rate</p>
              <p className="text-2xl font-bold text-foreground">{analytics.assignmentRate}%</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Completion Rate</p>
              <p className="text-2xl font-bold text-foreground">{analytics.completionRate}%</p>
            </div>
          </div>
        </Card>

        {/* Filters and Search */}
        <Card className="p-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="Search by title, description, department, or citizen..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48">
                <Filter size={16} className="mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="work_started">Work Started</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {getDepartments().map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept.replace("_", " ").charAt(0).toUpperCase() + dept.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={exportToCSV} variant="outline" className="w-full md:w-auto">
              <Download size={16} className="mr-2" />
              Export CSV
            </Button>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredComplaints.length} of {complaints.length} complaints
          </div>
        </Card>

        {complaints.length === 0 ? (
          <div className="text-center py-12 bg-card border border-border rounded-lg">
            <Shield size={48} className="mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No complaints yet</p>
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="text-center py-12 bg-card border border-border rounded-lg">
            <Search size={48} className="mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No complaints match your filters</p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setDepartmentFilter("all");
              }}
              className="mt-4"
            >
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredComplaints.map((complaint) => (
              <div
                key={complaint.id}
                className="p-6 bg-card border border-border rounded-lg hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-serif font-bold text-foreground mb-2">
                      {complaint.title}
                    </h3>
                    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mb-2">
                      <span className="capitalize">
                        {complaint.department.replace("_", " ")}
                      </span>
                      <span>•</span>
                      <span>{format(new Date(complaint.created_at), "MMM dd, yyyy")}</span>
                      {complaint.location && (
                        <>
                          <span>•</span>
                          <span>{complaint.location}</span>
                        </>
                      )}
                    </div>
                    <div className="flex gap-2 items-center text-sm">
                      <span className="text-muted-foreground">Citizen:</span>
                      <span className="font-medium">
                        {complaint.citizen?.full_name || "Unknown"}
                      </span>
                      {complaint.authority && (
                        <>
                          <span className="text-muted-foreground ml-4">Assigned to:</span>
                          <span className="font-medium">{complaint.authority.full_name}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {getStatusBadge(complaint.status)}
                  </div>
                </div>

                <p className="text-foreground mb-4">{complaint.description}</p>

                <Button
                  variant="outline"
                  onClick={() => viewComplaintDetails(complaint)}
                >
                  <Eye size={16} className="mr-2" />
                  View Full Details
                </Button>
              </div>
            ))}
          </div>
        )}

        <Dialog open={!!selectedComplaint} onOpenChange={() => setSelectedComplaint(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-serif">
                {selectedComplaint?.title}
              </DialogTitle>
            </DialogHeader>

            {selectedComplaint && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-bold mb-2">Description</h3>
                  <p className="text-muted-foreground">{selectedComplaint.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-bold mb-2">Department</h3>
                    <p className="capitalize">
                      {selectedComplaint.department.replace("_", " ")}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-bold mb-2">Status</h3>
                    {getStatusBadge(selectedComplaint.status)}
                  </div>
                </div>

                {updates.length > 0 && (
                  <div>
                    <h3 className="font-bold mb-3">Timeline Updates</h3>
                    <div className="space-y-3">
                      {updates.map((update) => (
                        <div
                          key={update.id}
                          className="p-3 bg-muted/30 rounded-lg border-l-4 border-primary"
                        >
                          <p className="text-sm text-muted-foreground mb-1">
                            {format(new Date(update.created_at), "MMM dd, yyyy 'at' h:mm a")}
                          </p>
                          <p>{update.update_text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {documents.length > 0 && (
                  <div>
                    <h3 className="font-bold mb-3">Proof Documents</h3>
                    <div className="space-y-2">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="p-3 bg-muted/30 rounded-lg flex justify-between items-center"
                        >
                          <div>
                            <p className="font-medium">{doc.file_name}</p>
                            <p className="text-sm text-muted-foreground">{doc.description}</p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(doc.document_url, "_blank")}
                          >
                            View
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default NGOComplaints;
