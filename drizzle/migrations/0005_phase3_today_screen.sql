ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS contact_phone text;

CREATE UNIQUE INDEX IF NOT EXISTS care_item_logs_item_slot_uniq ON public.care_item_logs (care_item_id, scheduled_for);

CREATE OR REPLACE FUNCTION public.get_my_hospital_contact()
RETURNS TABLE(hospital_id uuid, name text, contact_phone text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT h.id, h.name, h.contact_phone FROM public.hospitals h
  JOIN public.profiles p ON p.hospital_id = h.id
  WHERE p.user_id = auth.uid() LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.get_my_hospital_contact() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_hospital_contact() TO authenticated;

CREATE OR REPLACE FUNCTION public.set_hospital_contact_phone(_hospital_id uuid, _phone text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_hospital_admin_of(_hospital_id) THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF _phone IS NOT NULL AND length(_phone) > 40 THEN RAISE EXCEPTION 'telefone inválido'; END IF;
  UPDATE public.hospitals SET contact_phone = NULLIF(trim(_phone), ''), updated_at = now() WHERE id = _hospital_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.set_hospital_contact_phone(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_hospital_contact_phone(uuid, text) TO authenticated;

CREATE TABLE public.checklist_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL DEFAULT auth.uid(),
  hospital_id uuid REFERENCES public.hospitals(id),
  guide_step_id uuid NOT NULL REFERENCES public.guide_steps(id) ON DELETE CASCADE,
  mark_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patient_id, guide_step_id, mark_date)
);
GRANT SELECT, INSERT, DELETE ON public.checklist_marks TO authenticated;
GRANT ALL ON public.checklist_marks TO service_role;
ALTER TABLE public.checklist_marks ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.checklist_marks_set_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.patient_id := auth.uid();
  SELECT hospital_id INTO NEW.hospital_id FROM public.profiles WHERE user_id = auth.uid();
  RETURN NEW;
END $$;
CREATE TRIGGER checklist_marks_fields BEFORE INSERT ON public.checklist_marks
FOR EACH ROW EXECUTE FUNCTION public.checklist_marks_set_fields();

CREATE POLICY checklist_marks_select ON public.checklist_marks FOR SELECT TO authenticated
USING (patient_id = auth.uid() OR (hospital_id IS NOT NULL AND (SELECT public.is_hospital_admin_of(hospital_id))));
CREATE POLICY checklist_marks_insert_own ON public.checklist_marks FOR INSERT TO authenticated
WITH CHECK (patient_id = auth.uid());
CREATE POLICY checklist_marks_delete_own ON public.checklist_marks FOR DELETE TO authenticated
USING (patient_id = auth.uid());