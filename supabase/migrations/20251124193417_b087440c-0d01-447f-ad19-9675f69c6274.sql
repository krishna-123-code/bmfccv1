-- Create authority_reports table to track reports uploaded by authorities
CREATE TABLE IF NOT EXISTS public.authority_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
  authority_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  report_url text NOT NULL,
  status text DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected')),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.authority_reports ENABLE ROW LEVEL SECURITY;

-- Authorities can create reports for their own complaints
CREATE POLICY "Authorities can create own reports"
ON public.authority_reports
FOR INSERT
TO authenticated
WITH CHECK (
  authority_id = auth.uid() 
  AND has_role(auth.uid(), 'authority'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.complaints 
    WHERE id = complaint_id 
    AND assigned_authority_id = auth.uid()
  )
);

-- Authorities can view their own reports
CREATE POLICY "Authorities can view own reports"
ON public.authority_reports
FOR SELECT
TO authenticated
USING (authority_id = auth.uid() AND has_role(auth.uid(), 'authority'::app_role));

-- Admins and NGOs can view all authority reports
CREATE POLICY "Admins and NGOs can view all authority reports"
ON public.authority_reports
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) 
  OR has_role(auth.uid(), 'ngo'::app_role)
);

-- Admins can update authority report status
CREATE POLICY "Admins can update authority reports"
ON public.authority_reports
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add authority_report_id to reports table for NGO audits
ALTER TABLE public.reports 
ADD COLUMN IF NOT EXISTS authority_report_id uuid REFERENCES public.authority_reports(id) ON DELETE SET NULL;

-- Create trigger for updated_at
CREATE TRIGGER update_authority_reports_updated_at
BEFORE UPDATE ON public.authority_reports
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_authority_reports_complaint_id ON public.authority_reports(complaint_id);
CREATE INDEX IF NOT EXISTS idx_authority_reports_authority_id ON public.authority_reports(authority_id);
CREATE INDEX IF NOT EXISTS idx_reports_authority_report_id ON public.reports(authority_report_id);