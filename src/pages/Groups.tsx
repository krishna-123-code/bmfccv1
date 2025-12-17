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
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Users, Plus, UserPlus, LogOut, Crown, Loader2 } from "lucide-react";
import { format } from "date-fns";

interface Group {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
  member_count?: number;
  is_member?: boolean;
  is_owner?: boolean;
}

const Groups = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: "", description: "" });

  // Fetch groups with member count and membership status
  const { data: groups, isLoading } = useQuery({
    queryKey: ["groups", user?.id],
    queryFn: async () => {
      const { data: groupsData, error: groupsError } = await supabase
        .from("groups")
        .select("*")
        .order("created_at", { ascending: false });

      if (groupsError) throw groupsError;

      // Get member counts and membership status
      const groupsWithDetails = await Promise.all(
        (groupsData || []).map(async (group) => {
          const { count } = await supabase
            .from("group_members")
            .select("*", { count: "exact", head: true })
            .eq("group_id", group.id);

          const { data: membership } = await supabase
            .from("group_members")
            .select("id")
            .eq("group_id", group.id)
            .eq("user_id", user?.id)
            .maybeSingle();

          return {
            ...group,
            member_count: count || 0,
            is_member: !!membership,
            is_owner: group.created_by === user?.id,
          };
        })
      );

      return groupsWithDetails as Group[];
    },
    enabled: !!user,
  });

  // Create group mutation
  const createGroup = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      const { data: group, error } = await supabase
        .from("groups")
        .insert({ name: data.name, description: data.description, created_by: user?.id })
        .select()
        .single();

      if (error) throw error;

      // Auto-join creator as admin
      await supabase.from("group_members").insert({
        group_id: group.id,
        user_id: user?.id,
        role: "admin",
      });

      return group;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groups"] });
      setIsCreateOpen(false);
      setNewGroup({ name: "", description: "" });
      toast({ title: "Group created successfully!" });
    },
    onError: (error: Error) => {
      toast({ title: "Error creating group", description: error.message, variant: "destructive" });
    },
  });

  // Join group mutation
  const joinGroup = useMutation({
    mutationFn: async (groupId: string) => {
      const { error } = await supabase.from("group_members").insert({
        group_id: groupId,
        user_id: user?.id,
        role: "member",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groups"] });
      toast({ title: "Joined group successfully!" });
    },
    onError: (error: Error) => {
      toast({ title: "Error joining group", description: error.message, variant: "destructive" });
    },
  });

  // Leave group mutation
  const leaveGroup = useMutation({
    mutationFn: async (groupId: string) => {
      const { error } = await supabase
        .from("group_members")
        .delete()
        .eq("group_id", groupId)
        .eq("user_id", user?.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groups"] });
      toast({ title: "Left group successfully!" });
    },
    onError: (error: Error) => {
      toast({ title: "Error leaving group", description: error.message, variant: "destructive" });
    },
  });

  return (
    <DashboardLayout role="citizen">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Groups</h1>
            <p className="text-muted-foreground mt-1">
              Join or create groups for collaborative complaint filing
            </p>
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus size={16} />
                Create Group
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Group</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Group Name</Label>
                  <Input
                    id="name"
                    value={newGroup.name}
                    onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })}
                    placeholder="Enter group name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newGroup.description}
                    onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })}
                    placeholder="Describe your group's purpose"
                    rows={3}
                  />
                </div>
                <Button
                  onClick={() => createGroup.mutate(newGroup)}
                  disabled={!newGroup.name.trim() || createGroup.isPending}
                  className="w-full"
                >
                  {createGroup.isPending ? (
                    <Loader2 className="animate-spin mr-2" size={16} />
                  ) : null}
                  Create Group
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
        ) : groups?.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Groups Yet</h3>
              <p className="text-muted-foreground mb-4">
                Create a group to collaborate with other citizens on common issues
              </p>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus size={16} className="mr-2" />
                Create First Group
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups?.map((group) => (
              <Card key={group.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {group.name}
                        {group.is_owner && (
                          <Crown size={16} className="text-yellow-500" />
                        )}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Created {format(new Date(group.created_at), "MMM d, yyyy")}
                      </CardDescription>
                    </div>
                    <Badge variant={group.is_member ? "default" : "secondary"}>
                      <Users size={12} className="mr-1" />
                      {group.member_count}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {group.description || "No description provided"}
                  </p>
                  {group.is_member ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => leaveGroup.mutate(group.id)}
                      disabled={leaveGroup.isPending || group.is_owner}
                      className="w-full"
                    >
                      <LogOut size={14} className="mr-2" />
                      {group.is_owner ? "Owner (Cannot Leave)" : "Leave Group"}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => joinGroup.mutate(group.id)}
                      disabled={joinGroup.isPending}
                      className="w-full"
                    >
                      <UserPlus size={14} className="mr-2" />
                      Join Group
                    </Button>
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

export default Groups;
