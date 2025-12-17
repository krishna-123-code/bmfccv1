import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import DataTable from "@/components/DataTable";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Clock, AlertCircle, MessageSquare, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import FeedbackForm from "@/components/FeedbackForm";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface Complaint {
  id: string;
  title: string;
  description: string;
  department: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
}

interface ComplaintUpdate {
  id: number;
  update_text: string;
  created_at: string;
  status: string;
}

interface Feedback {
  id: number;
  rating: number;
  comment: string;
  created_at: string;
}

const ComplaintStatus = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [complaintFeedbacks, setComplaintFeedbacks] = useState<Map<string, Feedback>>(new Map());
  const [expandedComplaint, setExpandedComplaint] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const statusColors: Record<string, string> = {
    pending: "bg-yellow-500/10 text-yellow-700 border-yellow-300",
    in_progress: "bg-blue-500/10 text-blue-700 border-blue-300",
    work_started: "bg-purple-500/10 text-purple-700 border-purple-300",
    completed: "bg-green-500/10 text-green-700 border-green-300",
    rejected: "bg-red-500/10 text-red-700 border-red-300",
  };

  const priorityColors: Record<string, string> = {
    low: "bg-blue-500/10 text-blue-700 border-blue-300",
    medium: "bg-yellow-500/10 text-yellow-700 border-yellow-300",
    high: "bg-red-500/10 text-red-700 border-red-300",
  };

  // Fetch complaints for current user
  useEffect(() => {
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
      } else {
        setComplaints(data || []);
        // Fetch feedback for all complaints
        if (data && data.length > 0) {
          data.forEach(complaint => {
            fetchComplaintFeedback(complaint.id);
          });
        }
      }
      setLoading(false);
    };

    fetchComplaints();
  }, [user]);

  // Fetch feedback for a specific complaint
  const fetchComplaintFeedback = async (complaintId: string) => {
    const { data, error } = await supabase
      .from("feedback")
      .select("*")
      .eq("complaint_id", complaintId)
      .maybeSingle();

    if (!error && data) {
      setComplaintFeedbacks(prev => new Map(prev).set(complaintId, data));
    }
  };

  // Set up real-time subscription
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("complaint-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "complaints",
          filter: `citizen_id=eq.${user.id}`,
        },
        (payload) => {
          console.log("Complaint change received:", payload);
          
          if (payload.eventType === "INSERT") {
            setComplaints((prev) => [payload.new as Complaint, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setComplaints((prev) =>
              prev.map((c) =>
                c.id === payload.new.id ? (payload.new as Complaint) : c
              )
            );
            if (selectedComplaint?.id === payload.new.id) {
              setSelectedComplaint(payload.new as Complaint);
            }
          } else if (payload.eventType === "DELETE") {
            setComplaints((prev) => prev.filter((c) => c.id !== payload.old.id));
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "complaint_updates",
        },
        () => {
          // Refresh complaints when updates occur
          if (user) {
            fetchComplaintFeedback(complaints[0]?.id);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, complaints]);

  // Calculate statistics
  const stats = {
    total: complaints.length,
    pending: complaints.filter((c) => c.status === "pending").length,
    inProgress: complaints.filter((c) => c.status === "in_progress" || c.status === "work_started").length,
    completed: complaints.filter((c) => c.status === "completed").length,
  };

  const columns = [
    {
      key: "id",
      label: "ID",
      className: "font-mono text-xs",
      render: (item: Complaint) => item.id.substring(0, 8),
    },
    {
      key: "title",
      label: "Title",
      className: "font-medium",
    },
    {
      key: "department",
      label: "Department",
      className: "text-muted-foreground capitalize",
      render: (item: Complaint) => item.department.replace("_", " "),
    },
    {
      key: "priority",
      label: "Priority",
      render: (item: Complaint) => (
        <Badge variant="outline" className={priorityColors[item.priority] || ""}>
          {item.priority.toUpperCase()}
        </Badge>
      ),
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
      label: "Submitted",
      className: "text-muted-foreground",
      render: (item: Complaint) => format(new Date(item.created_at), "MMM dd, yyyy"),
    },
  ];

  return (
    <DashboardLayout role="citizen">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">
            Complaint Status
          </h1>
          <p className="text-muted-foreground mt-2">
            Track the progress of your submitted complaints in real-time
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground mt-4">Loading your complaints...</p>
          </div>
        ) : complaints.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Complaints Yet</h3>
              <p className="text-muted-foreground">
                You haven't submitted any complaints. Start by reporting an issue.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-fade-in">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total</CardTitle>
                  <AlertCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.total}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending</CardTitle>
                  <Clock className="h-4 w-4 text-yellow-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.pending}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">In Progress</CardTitle>
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.inProgress}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Completed</CardTitle>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.completed}</div>
                </CardContent>
              </Card>
            </div>

            {/* Complaints List with Feedback */}
            <div className="space-y-4 animate-fade-in">
              {complaints.map((complaint) => {
                const hasFeedback = complaintFeedbacks.has(complaint.id);
                const feedback = complaintFeedbacks.get(complaint.id);
                const isCompleted = complaint.status === "completed";
                const isExpanded = expandedComplaint === complaint.id;

                return (
                  <Card key={complaint.id} className="overflow-hidden">
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => setExpandedComplaint(isExpanded ? null : complaint.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <CardTitle className="text-lg font-serif">{complaint.title}</CardTitle>
                            <Badge className={statusColors[complaint.status]} variant="outline">
                              {complaint.status.replace("_", " ").toUpperCase()}
                            </Badge>
                            {isCompleted && (
                              <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-300">
                                <MessageSquare className="w-3 h-3 mr-1" />
                                {hasFeedback ? "Feedback Given" : "Give Feedback"}
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {complaint.description.slice(0, 100)}...
                          </p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span className="capitalize">{complaint.department.replace("_", " ")}</span>
                            <span>•</span>
                            <span>{format(new Date(complaint.created_at), "MMM dd, yyyy")}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>
                      </div>
                    </CardHeader>

                    {isExpanded && (
                      <CardContent className="border-t">
                        <div className="space-y-4 pt-4">
                          {/* Complaint Details */}
                          <div>
                            <h4 className="font-semibold text-sm mb-2">Full Description</h4>
                            <p className="text-sm text-muted-foreground">{complaint.description}</p>
                          </div>

                          {/* Feedback Section - Only for completed complaints */}
                          {isCompleted && (
                            <div className="border-t pt-4">
                              {hasFeedback ? (
                                <div className="space-y-3">
                                  <h4 className="font-semibold text-sm flex items-center gap-2">
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                    Your Feedback for this Complaint
                                  </h4>
                                  <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium">Rating:</span>
                                      <div className="flex gap-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                          <CheckCircle
                                            key={star}
                                            size={16}
                                            className={
                                              star <= (feedback?.rating || 0)
                                                ? "fill-yellow-400 text-yellow-400"
                                                : "text-muted-foreground"
                                            }
                                          />
                                        ))}
                                      </div>
                                    </div>
                                    <div>
                                      <span className="text-sm font-medium">Comment:</span>
                                      <p className="text-sm text-muted-foreground mt-1">{feedback?.comment}</p>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                      Submitted on {format(new Date(feedback?.created_at || ''), "MMM dd, yyyy")}
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  <h4 className="font-semibold text-sm flex items-center gap-2">
                                    <MessageSquare className="h-4 w-4 text-primary" />
                                    Give Feedback for this Resolved Complaint
                                  </h4>
                                  <div className="bg-primary/5 p-4 rounded-lg">
                                    <p className="text-sm text-muted-foreground mb-4">
                                      This complaint has been marked as completed. Please share your experience with the resolution.
                                    </p>
                                    <FeedbackForm
                                      complaintId={complaint.id}
                                      onSubmitted={() => fetchComplaintFeedback(complaint.id)}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    )}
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

export default ComplaintStatus;
