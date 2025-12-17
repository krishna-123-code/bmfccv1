-- Create groups table for collaborative complaint filing
CREATE TABLE public.groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    created_by UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create group_members table for membership
CREATE TABLE public.group_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(group_id, user_id)
);

-- Enable RLS on both tables
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

-- RLS Policies for groups
CREATE POLICY "Citizens can view all groups"
ON public.groups FOR SELECT
USING (has_role(auth.uid(), 'citizen'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Citizens can create groups"
ON public.groups FOR INSERT
WITH CHECK (has_role(auth.uid(), 'citizen'::app_role) AND created_by = auth.uid());

CREATE POLICY "Group creators can update their groups"
ON public.groups FOR UPDATE
USING (created_by = auth.uid());

CREATE POLICY "Group creators can delete their groups"
ON public.groups FOR DELETE
USING (created_by = auth.uid());

-- RLS Policies for group_members
CREATE POLICY "Users can view group members"
ON public.group_members FOR SELECT
USING (has_role(auth.uid(), 'citizen'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can join groups"
ON public.group_members FOR INSERT
WITH CHECK (has_role(auth.uid(), 'citizen'::app_role) AND user_id = auth.uid());

CREATE POLICY "Users can leave groups"
ON public.group_members FOR DELETE
USING (user_id = auth.uid());

-- Add trigger for updated_at on groups
CREATE TRIGGER update_groups_updated_at
BEFORE UPDATE ON public.groups
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();