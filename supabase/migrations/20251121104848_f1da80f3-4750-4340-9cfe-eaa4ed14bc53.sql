-- Enable RLS on reports table if not already enabled
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- NGO can view all published reports and their own drafts
CREATE POLICY "NGOs can view published reports and own drafts"
ON public.reports
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'ngo'::app_role) 
  AND (status = 'published' OR created_by = auth.uid())
);

-- NGO can insert their own reports
CREATE POLICY "NGOs can create reports"
ON public.reports
FOR INSERT
TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'ngo'::app_role) AND created_by = auth.uid()
);

-- NGO can update only their own draft reports
CREATE POLICY "NGOs can update own draft reports"
ON public.reports
FOR UPDATE
TO authenticated
USING (
  has_role(auth.uid(), 'ngo'::app_role) 
  AND created_by = auth.uid() 
  AND status = 'draft'
)
WITH CHECK (
  has_role(auth.uid(), 'ngo'::app_role) 
  AND created_by = auth.uid()
);

-- NGO can delete only their own draft reports
CREATE POLICY "NGOs can delete own draft reports"
ON public.reports
FOR DELETE
TO authenticated
USING (
  has_role(auth.uid(), 'ngo'::app_role) 
  AND created_by = auth.uid() 
  AND status = 'draft'
);

-- Admin and Authority policies for reports
CREATE POLICY "Admins can manage all reports"
ON public.reports
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authorities can view published reports"
ON public.reports
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'authority'::app_role) AND status = 'published'
);

-- Citizens can view published reports
CREATE POLICY "Citizens can view published reports"
ON public.reports
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'citizen'::app_role) AND status = 'published'
);