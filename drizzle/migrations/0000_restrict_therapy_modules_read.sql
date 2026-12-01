DROP POLICY IF EXISTS "Authenticated can read therapy modules" ON public.therapy_modules;
CREATE POLICY "Authenticated can read active therapy modules"
ON public.therapy_modules FOR SELECT TO authenticated
USING (is_active = true OR (select public.has_role((select auth.uid()), 'hospital_admin')));