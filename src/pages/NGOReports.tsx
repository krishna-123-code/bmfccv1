import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Download, Calendar, User, MapPin, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

interface AuthorityReport {
  id: string;
  title: string;
  description: string | null;
  report_url: string;
  status: string;
  created_at: string;
  complaint_id: string;
  authority_id: string;
  authority?: {
    full_name: string;
    email: string;
  };
  complaint?: {
    title: string;
    description: string;
    department: string;
    status: string;
    location: string | null;
    citizen_id: string;
  };
}

const NGOReports = () => {
  const [reports, setReports] = useState<AuthorityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchAuthorityReports();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('authority_reports_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'authority_reports'
        },
        () => {
          fetchAuthorityReports();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchAuthorityReports = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("authority_reports")
        .select(`
          *,
          authority:profiles!authority_reports_authority_id_fkey(full_name, email),
          complaint:complaints!authority_reports_complaint_id_fkey(title, description, department, status, location, citizen_id)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Transform data to match our interface (handle single object for foreign keys)
      const transformedData = (data || []).map((report: any) => ({
        ...report,
        authority: Array.isArray(report.authority) ? report.authority[0] : report.authority,
        complaint: Array.isArray(report.complaint) ? report.complaint[0] : report.complaint,
      }));
      
      setReports(transformedData);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (reportUrl: string, fileName: string) => {
    try {
      const link = document.createElement('a');
      link.href = reportUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to download report",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusStyles: Record<string, string> = {
      submitted: "bg-blue-500",
      reviewed: "bg-green-500",
      pending: "bg-yellow-500",
    };
    return (
      <Badge className={statusStyles[status] || "bg-gray-500"}>
        {status}
      </Badge>
    );
  };

  if (loading) {
    return (
      <DashboardLayout role="ngo">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Authority Reports</h1>
            <p className="text-muted-foreground">Review reports submitted by authorities</p>
          </div>
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2 mt-2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full mt-2" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="ngo">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Authority Reports</h1>
          <p className="text-muted-foreground">
            Review and audit reports submitted by authorities for completed complaints
          </p>
        </div>

        {/* Statistics */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{reports.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Submitted</CardTitle>
              <AlertCircle className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {reports.filter(r => r.status === 'submitted').length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Reviewed</CardTitle>
              <AlertCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {reports.filter(r => r.status === 'reviewed').length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Reports List */}
        <div className="space-y-4">
          {reports.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No Reports Available</p>
                <p className="text-sm text-muted-foreground">
                  Authority reports will appear here once submitted
                </p>
              </CardContent>
            </Card>
          ) : (
            reports.map((report) => (
              <Card key={report.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle>{report.title}</CardTitle>
                      <CardDescription>
                        Related Complaint: {report.complaint?.title || "N/A"}
                      </CardDescription>
                    </div>
                    {getStatusBadge(report.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Description */}
                  {report.description && (
                    <div>
                      <p className="text-sm text-muted-foreground">{report.description}</p>
                    </div>
                  )}

                  {/* Complaint Details */}
                  {report.complaint && (
                    <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                      <h4 className="font-semibold text-sm">Complaint Details</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Department:</span>
                          <span className="font-medium">{report.complaint.department}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Status:</span>
                          <Badge variant="outline">{report.complaint.status}</Badge>
                        </div>
                        {report.complaint.location && (
                          <div className="flex items-center gap-2 col-span-2">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Location:</span>
                            <span className="font-medium">{report.complaint.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Authority & Date Info */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Authority:</span>
                        <span className="font-medium">
                          {report.authority?.full_name || "Unknown"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Submitted:</span>
                        <span className="font-medium">
                          {format(new Date(report.created_at), "PPP")}
                        </span>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleDownload(report.report_url, `${report.title}.pdf`)}
                      variant="outline"
                      size="sm"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Report
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default NGOReports;
