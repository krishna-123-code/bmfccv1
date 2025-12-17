-- Add foreign key relationship between authority_reports.authority_id and profiles.id
ALTER TABLE public.authority_reports
ADD CONSTRAINT authority_reports_authority_id_fkey
FOREIGN KEY (authority_id)
REFERENCES public.profiles(id)
ON DELETE CASCADE;