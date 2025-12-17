-- Add budget_id foreign key to complaints table
ALTER TABLE public.complaints
ADD COLUMN budget_id uuid REFERENCES public.budgets(id);

-- Add index for better query performance
CREATE INDEX idx_complaints_budget_id ON public.complaints(budget_id);

-- Add comment
COMMENT ON COLUMN public.complaints.budget_id IS 'Reference to the published budget this complaint is related to';