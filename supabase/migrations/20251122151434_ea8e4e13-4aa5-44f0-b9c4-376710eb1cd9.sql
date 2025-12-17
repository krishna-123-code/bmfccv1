-- Add search_path to security definer functions for protection against search_path manipulation
ALTER FUNCTION public.handle_new_user() SET search_path = public;
ALTER FUNCTION public.set_complaint_assigned_at() SET search_path = public;
ALTER FUNCTION public.auto_set_citizen_id() SET search_path = public;