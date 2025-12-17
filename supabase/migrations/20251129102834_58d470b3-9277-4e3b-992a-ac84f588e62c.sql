-- Create budget_updates table to cache PIB press releases
CREATE TABLE IF NOT EXISTS public.budget_updates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  link TEXT NOT NULL UNIQUE,
  description TEXT,
  pub_date TIMESTAMP WITH TIME ZONE NOT NULL,
  author TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.budget_updates ENABLE ROW LEVEL SECURITY;

-- Anyone can view budget updates (public data)
CREATE POLICY "Anyone can view budget updates"
  ON public.budget_updates
  FOR SELECT
  USING (true);

-- Create index on pub_date for faster sorting
CREATE INDEX idx_budget_updates_pub_date ON public.budget_updates(pub_date DESC);

-- Create index on link for faster lookups when checking duplicates
CREATE INDEX idx_budget_updates_link ON public.budget_updates(link);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_budget_updates_updated_at
  BEFORE UPDATE ON public.budget_updates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();