ALTER TABLE public.patient_invites
  ADD COLUMN discharge_date date,
  ADD COLUMN template_id uuid REFERENCES public.care_plan_templates(id) ON DELETE SET NULL,
  ADD COLUMN care_plan_id uuid REFERENCES public.care_plans(id) ON DELETE SET NULL;

ALTER TABLE public.care_item_schedules
  ADD COLUMN is_active boolean NOT NULL DEFAULT true;

CREATE INDEX patient_invites_template_idx ON public.patient_invites (template_id);
CREATE INDEX patient_invites_care_plan_idx ON public.patient_invites (care_plan_id);
CREATE INDEX care_item_schedules_item_active_idx ON public.care_item_schedules (care_item_id, is_active);

ALTER TABLE public.patient_invites
  ADD CONSTRAINT patient_invites_template_requires_discharge_date
  CHECK (template_id IS NULL OR discharge_date IS NOT NULL) NOT VALID;
ALTER TABLE public.patient_invites VALIDATE CONSTRAINT patient_invites_template_requires_discharge_date;

ALTER TABLE public.care_plan_template_items
  ADD CONSTRAINT care_plan_template_items_end_or_continuous
  CHECK (continuous_use OR default_duration_days IS NOT NULL) NOT VALID;
ALTER TABLE public.care_plan_template_items VALIDATE CONSTRAINT care_plan_template_items_end_or_continuous;

COMMENT ON COLUMN public.patient_invites.discharge_date IS 'Data da alta informada pelo hospital; usada para criar o plano no resgate do convite.';
COMMENT ON COLUMN public.patient_invites.template_id IS 'Modelo opcional aplicado ao plano quando o paciente conclui o cadastro.';
COMMENT ON COLUMN public.patient_invites.care_plan_id IS 'Plano criado e vinculado após o resgate do convite.';
COMMENT ON COLUMN public.care_item_schedules.is_active IS 'Horários desativados são preservados para manter o histórico dos registros.';

CREATE OR REPLACE FUNCTION public.create_care_plan_from_invite(_invite_id uuid, _patient_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_invite record;
  v_plan_id uuid;
BEGIN
  SELECT i.id, i.hospital_id, i.discharge_date, i.template_id, i.created_by, i.care_plan_id
  INTO v_invite
  FROM public.patient_invites i
  WHERE i.id = _invite_id
    AND i.redeemed_by = _patient_id
    AND i.hospital_id IS NOT NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Convite ou vínculo do paciente não encontrado';
  END IF;

  IF v_invite.care_plan_id IS NOT NULL THEN
    RETURN v_invite.care_plan_id;
  END IF;

  IF v_invite.discharge_date IS NULL AND v_invite.template_id IS NULL THEN
    RETURN NULL;
  END IF;

  IF v_invite.discharge_date IS NULL THEN
    RAISE EXCEPTION 'Informe a data da alta para aplicar um modelo';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = _patient_id AND p.hospital_id = v_invite.hospital_id
  ) THEN
    RAISE EXCEPTION 'O paciente não está vinculado ao hospital do convite';
  END IF;

  IF v_invite.template_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.care_plan_templates t
    WHERE t.id = v_invite.template_id AND t.hospital_id = v_invite.hospital_id
  ) THEN
    RAISE EXCEPTION 'O modelo não pertence ao hospital do convite';
  END IF;

  INSERT INTO public.care_plans (patient_id, hospital_id, discharge_date, status, created_by)
  VALUES (_patient_id, v_invite.hospital_id, v_invite.discharge_date, 'ativo', v_invite.created_by)
  RETURNING id INTO v_plan_id;

  IF v_invite.template_id IS NOT NULL THEN
    INSERT INTO public.care_items (
      care_plan_id, patient_id, hospital_id, item_type, title, dose, route,
      location, material, instructions, warning_signs, start_date, end_date,
      continuous_use, module_id, status, created_by
    )
    SELECT
      v_plan_id, _patient_id, v_invite.hospital_id, ti.item_type, ti.title, ti.dose, ti.route,
      ti.location, ti.material, ti.instructions, ti.warning_signs,
      v_invite.discharge_date + ti.default_start_offset_days,
      CASE WHEN ti.continuous_use THEN NULL
        ELSE v_invite.discharge_date + ti.default_start_offset_days + ti.default_duration_days END,
      ti.continuous_use, ti.module_id, 'ativo', v_invite.created_by
    FROM public.care_plan_template_items ti
    WHERE ti.template_id = v_invite.template_id
    ORDER BY ti.sort_order, ti.created_at;
  END IF;

  UPDATE public.patient_invites
  SET care_plan_id = v_plan_id
  WHERE id = _invite_id;

  RETURN v_plan_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_care_plan_from_invite(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_care_plan_from_invite(uuid, uuid) TO service_role;