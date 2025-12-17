-- Create government_schemes table for storing scheme data
CREATE TABLE IF NOT EXISTS public.government_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_name TEXT NOT NULL,
  ministry TEXT NOT NULL,
  allocation_current BIGINT NOT NULL,
  allocation_previous BIGINT,
  fiscal_year TEXT NOT NULL,
  description TEXT,
  category TEXT,
  beneficiaries TEXT,
  official_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.government_schemes ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view government schemes (public information)
CREATE POLICY "Anyone can view government schemes"
ON public.government_schemes
FOR SELECT
USING (true);

-- Policy: Only admins can insert schemes
CREATE POLICY "Admins can insert schemes"
ON public.government_schemes
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Policy: Only admins can update schemes
CREATE POLICY "Admins can update schemes"
ON public.government_schemes
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Policy: Only admins can delete schemes
CREATE POLICY "Admins can delete schemes"
ON public.government_schemes
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for updated_at
CREATE TRIGGER update_government_schemes_updated_at
BEFORE UPDATE ON public.government_schemes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample government schemes data for 2024-25
INSERT INTO public.government_schemes (scheme_name, ministry, allocation_current, allocation_previous, fiscal_year, description, category, beneficiaries, official_url) VALUES
('PM-KISAN', 'Agriculture & Farmers Welfare', 6000000, 6000000, '2024-25', 'Direct income support to farmers', 'agriculture', 'Small and marginal farmers', 'https://pmkisan.gov.in/'),
('MGNREGA', 'Rural Development', 8600000, 7300000, '2024-25', 'Rural employment guarantee scheme', 'rural', 'Rural households', 'https://nrega.nic.in/'),
('Pradhan Mantri Awas Yojana', 'Housing and Urban Affairs', 8067100, 7950000, '2024-25', 'Housing for all scheme', 'urban', 'Urban and rural poor', 'https://pmaymis.gov.in/'),
('Jal Jeevan Mission', 'Jal Shakti', 7016300, 6000000, '2024-25', 'Piped water supply to every household', 'infrastructure', 'Rural households', 'https://jaljeevanmission.gov.in/'),
('PM Fasal Bima Yojana', 'Agriculture & Farmers Welfare', 1460000, 1350000, '2024-25', 'Crop insurance scheme', 'agriculture', 'Farmers', 'https://pmfby.gov.in/'),
('Ayushman Bharat', 'Health & Family Welfare', 720000, 640000, '2024-25', 'Health insurance for poor families', 'health', 'Low-income families', 'https://pmjay.gov.in/'),
('Samagra Shiksha Abhiyan', 'Education', 2200000, 2000000, '2024-25', 'Integrated education scheme', 'education', 'School children', 'https://samagra.education.gov.in/'),
('Swachh Bharat Mission', 'Jal Shakti', 850000, 800000, '2024-25', 'Clean India Mission', 'infrastructure', 'All citizens', 'https://swachhbharatmission.gov.in/'),
('PM Ujjwala Yojana', 'Petroleum & Natural Gas', 800000, 600000, '2024-25', 'Free LPG connections to poor households', 'rural', 'BPL families', 'https://www.pmujjwalayojana.com/'),
('National Rural Livelihoods Mission', 'Rural Development', 1377300, 1230000, '2024-25', 'Poverty alleviation program', 'rural', 'Rural poor households', 'https://nrlm.gov.in/');