-- Allow NGOs to read all profiles (needed for complaint verification)
CREATE POLICY "NGOs can read all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'ngo'::app_role));