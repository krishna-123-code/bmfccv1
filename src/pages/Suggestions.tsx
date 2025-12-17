import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Lightbulb, Plus, Clock, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { format } from "date-fns";

interface Suggestion {
  id: number;
  title: string;
  description: string;
  category: string | null;
  status: "pending" | "approved" | "rejected";
  review_comment: string | null;
  created_at: string;
}

const CATEGORIES = [
  "Infrastructure",
  "Education",
  "Healthcare",
  "Transportation",
  "Environment",
  "Public Safety",
  "Other",
];

const Suggestions = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newSuggestion, setNewSuggestion] = useState({
    title: "",
    description: "",
    category: "",
  });

  // Fetch user's suggestions
  const { data: suggestions, isLoading } = useQuery({
    queryKey: ["suggestions", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("suggestions")
        .select("*")
        .eq("citizen_id", user?.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Suggestion[];
    },
    enabled: !!user,
  });

  // Create suggestion mutation
  const createSuggestion = useMutation({
    mutationFn: async (data: { title: string; description: string; category: string }) => {
      const { error } = await supabase.from("suggestions").insert({
        title: data.title,
        description: data.description,
        category: data.category || null,
        citizen_id: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suggestions"] });
      setIsCreateOpen(false);
      setNewSuggestion({ title: "", description: "", category: "" });
      toast({ title: "Suggestion submitted successfully!" });
    },
    onError: (error: Error) => {
      toast({ title: "Error submitting suggestion", description: error.message, variant: "destructive" });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-green-500/10 text-green-600 hover:bg-green-500/20">
            <CheckCircle size={12} className="mr-1" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-red-500/10 text-red-600 hover:bg-red-500/20">
            <XCircle size={12} className="mr-1" />
            Rejected
          </Badge>
        );
      default:
        return (
          <Badge className="bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20">
            <Clock size={12} className="mr-1" />
            Pending
          </Badge>
        );
    }
  };

  return (
    <DashboardLayout role="citizen">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Suggestions</h1>
            <p className="text-muted-foreground mt-1">
              Share your ideas to improve public services
            </p>
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus size={16} />
                New Suggestion
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Submit New Suggestion</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={newSuggestion.title}
                    onChange={(e) => setNewSuggestion({ ...newSuggestion, title: e.target.value })}
                    placeholder="Brief title for your suggestion"
                    maxLength={100}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={newSuggestion.category}
                    onValueChange={(value) => setNewSuggestion({ ...newSuggestion, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newSuggestion.description}
                    onChange={(e) => setNewSuggestion({ ...newSuggestion, description: e.target.value })}
                    placeholder="Describe your suggestion in detail..."
                    rows={5}
                    maxLength={1000}
                  />
                  <p className="text-xs text-muted-foreground text-right">
                    {newSuggestion.description.length}/1000
                  </p>
                </div>
                <Button
                  onClick={() => createSuggestion.mutate(newSuggestion)}
                  disabled={!newSuggestion.title.trim() || !newSuggestion.description.trim() || createSuggestion.isPending}
                  className="w-full"
                >
                  {createSuggestion.isPending ? (
                    <Loader2 className="animate-spin mr-2" size={16} />
                  ) : null}
                  Submit Suggestion
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-6 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/2 mt-2" />
                </CardHeader>
                <CardContent>
                  <div className="h-16 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : suggestions?.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Lightbulb className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Suggestions Yet</h3>
              <p className="text-muted-foreground mb-4">
                Share your ideas to help improve public services in your area
              </p>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus size={16} className="mr-2" />
                Submit First Suggestion
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {suggestions?.map((suggestion) => (
              <Card key={suggestion.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg">{suggestion.title}</CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        {suggestion.category && (
                          <Badge variant="outline">{suggestion.category}</Badge>
                        )}
                        <span>•</span>
                        <span>{format(new Date(suggestion.created_at), "MMM d, yyyy")}</span>
                      </CardDescription>
                    </div>
                    {getStatusBadge(suggestion.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {suggestion.description}
                  </p>
                  {suggestion.review_comment && (
                    <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                      <p className="text-sm font-medium mb-1">Admin Response:</p>
                      <p className="text-sm text-muted-foreground">{suggestion.review_comment}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Suggestions;
