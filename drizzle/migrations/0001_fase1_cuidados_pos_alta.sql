COMMENT ON COLUMN public.profiles.tipo_sonda IS 'Opcional: usado apenas quando a alta envolve sonda; não identifica todos os pacientes.';

CREATE TABLE public.care_team (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id),
  relationship text NOT NULL,
  invited_by uuid NOT NULL DEFAULT auth.uid(),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT care_team_user_patient_unique UNIQUE (user_id, patient_id),
  CONSTRAINT care_team_distinct_users CHECK (user_id <> patient_id),
  CONSTRAINT care_team_relationship_not_blank CHECK (length(trim(relationship)) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.care_team TO authenticated;
GRANT ALL ON public.care_team TO service_role;
ALTER TABLE public.care_team ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.care_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id),
  discharge_date date NOT NULL,
  status text NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'encerrado')),
  notes text,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.care_plans TO authenticated;
GRANT ALL ON public.care_plans TO service_role;
ALTER TABLE public.care_plans ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.care_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  care_plan_id uuid NOT NULL REFERENCES public.care_plans(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id),
  item_type text NOT NULL CHECK (item_type IN ('medicamento', 'curativo', 'retorno_consulta', 'exame', 'outro')),
  title text NOT NULL,
  dose text,
  route text,
  location text,
  material text,
  instructions text,
  warning_signs text,
  start_date date NOT NULL,
  end_date date,
  continuous_use boolean NOT NULL DEFAULT false,
  module_id uuid REFERENCES public.therapy_modules(id),
  status text NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'encerrado')),
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT care_items_title_not_blank CHECK (length(trim(title)) > 0),
  CONSTRAINT care_items_valid_end CHECK (end_date IS NULL OR end_date >= start_date),
  CONSTRAINT care_items_end_or_continuous CHECK (continuous_use OR end_date IS NOT NULL),
  CONSTRAINT care_items_continuous_has_no_end CHECK (NOT continuous_use OR end_date IS NULL)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.care_items TO authenticated;
GRANT ALL ON public.care_items TO service_role;
ALTER TABLE public.care_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.care_item_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  care_item_id uuid NOT NULL REFERENCES public.care_items(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id),
  fixed_time time,
  interval_hours integer,
  weekdays smallint[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6]::smallint[],
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT care_item_schedules_one_mode CHECK (
    (fixed_time IS NOT NULL AND interval_hours IS NULL)
    OR (fixed_time IS NULL AND interval_hours IS NOT NULL AND interval_hours > 0)
  ),
  CONSTRAINT care_item_schedules_valid_weekdays CHECK (
    cardinality(weekdays) > 0 AND weekdays <@ ARRAY[0,1,2,3,4,5,6]::smallint[]
  ),
  CONSTRAINT care_item_schedules_timezone_not_blank CHECK (length(trim(timezone)) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.care_item_schedules TO authenticated;
GRANT ALL ON public.care_item_schedules TO service_role;
ALTER TABLE public.care_item_schedules ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.care_item_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  care_item_id uuid NOT NULL REFERENCES public.care_items(id) ON DELETE CASCADE,
  schedule_id uuid REFERENCES public.care_item_schedules(id) ON DELETE SET NULL,
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id),
  scheduled_for timestamptz NOT NULL,
  actual_at timestamptz,
  status text NOT NULL CHECK (status IN ('feito', 'pulado', 'atrasado')),
  note text,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT care_item_logs_done_has_actual_at CHECK (status <> 'feito' OR actual_at IS NOT NULL)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.care_item_logs TO authenticated;
GRANT ALL ON public.care_item_logs TO service_role;
ALTER TABLE public.care_item_logs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.care_plan_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  name text NOT NULL,
  discharge_type text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT care_plan_templates_name_not_blank CHECK (length(trim(name)) > 0),
  CONSTRAINT care_plan_templates_discharge_type_not_blank CHECK (length(trim(discharge_type)) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.care_plan_templates TO authenticated;
GRANT ALL ON public.care_plan_templates TO service_role;
ALTER TABLE public.care_plan_templates ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.care_plan_template_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.care_plan_templates(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('medicamento', 'curativo', 'retorno_consulta', 'exame', 'outro')),
  title text NOT NULL,
  dose text,
  route text,
  location text,
  material text,
  instructions text,
  warning_signs text,
  module_id uuid REFERENCES public.therapy_modules(id),
  default_start_offset_days integer NOT NULL DEFAULT 0,
  default_duration_days integer CHECK (default_duration_days IS NULL OR default_duration_days > 0),
  continuous_use boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT care_plan_template_items_title_not_blank CHECK (length(trim(title)) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.care_plan_template_items TO authenticated;
GRANT ALL ON public.care_plan_template_items TO service_role;
ALTER TABLE public.care_plan_template_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.patient_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  care_plan_id uuid NOT NULL REFERENCES public.care_plans(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id),
  checkin_day integer NOT NULL CHECK (checkin_day IN (2, 7, 30)),
  due_date date NOT NULL,
  responses jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(responses) = 'object'),
  alert_flag boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT patient_checkins_plan_day_unique UNIQUE (care_plan_id, checkin_day)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.patient_checkins TO authenticated;
GRANT ALL ON public.patient_checkins TO service_role;
ALTER TABLE public.patient_checkins ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.incident_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  care_plan_id uuid REFERENCES public.care_plans(id) ON DELETE SET NULL,
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id),
  incident_type text NOT NULL CHECK (incident_type IN ('febre', 'sangramento', 'dor', 'secrecao_curativo', 'outro')),
  started_at timestamptz NOT NULL,
  severity text NOT NULL DEFAULT 'nao_informada' CHECK (severity IN ('leve', 'moderada', 'grave', 'nao_informada')),
  note text,
  resolved_at timestamptz,
  resolved_by uuid,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.incident_reports TO authenticated;
GRANT ALL ON public.incident_reports TO service_role;
ALTER TABLE public.incident_reports ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  hospital_id uuid REFERENCES public.hospitals(id),
  terms_version text NOT NULL,
  privacy_version text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT consents_user_versions_unique UNIQUE (user_id, terms_version, privacy_version),
  CONSTRAINT consents_terms_version_not_blank CHECK (length(trim(terms_version)) > 0),
  CONSTRAINT consents_privacy_version_not_blank CHECK (length(trim(privacy_version)) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consents TO authenticated;
GRANT ALL ON public.consents TO service_role;
ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  platform text,
  is_active boolean NOT NULL DEFAULT true,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE CASCADE,
  module_id uuid REFERENCES public.therapy_modules(id),
  slug text NOT NULL,
  title text NOT NULL,
  description text,
  content_type text NOT NULL DEFAULT 'guide' CHECK (content_type IN ('guide', 'checklist')),
  responsible text,
  reviewed_on date,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT guides_slug_not_blank CHECK (length(trim(slug)) > 0),
  CONSTRAINT guides_title_not_blank CHECK (length(trim(title)) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guides TO authenticated;
GRANT ALL ON public.guides TO service_role;
ALTER TABLE public.guides ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.guide_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guide_id uuid NOT NULL REFERENCES public.guides(id) ON DELETE CASCADE,
  step_order integer NOT NULL CHECK (step_order > 0),
  title text NOT NULL,
  instruction text NOT NULL,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT guide_steps_guide_order_unique UNIQUE (guide_id, step_order),
  CONSTRAINT guide_steps_title_not_blank CHECK (length(trim(title)) > 0),
  CONSTRAINT guide_steps_instruction_not_blank CHECK (length(trim(instruction)) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guide_steps TO authenticated;
GRANT ALL ON public.guide_steps TO service_role;
ALTER TABLE public.guide_steps ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX care_plans_one_active_per_patient ON public.care_plans (patient_id) WHERE status = 'ativo';
CREATE INDEX care_plans_hospital_patient_idx ON public.care_plans (hospital_id, patient_id);
CREATE INDEX care_plans_patient_created_idx ON public.care_plans (patient_id, created_at DESC);
CREATE INDEX care_team_user_patient_idx ON public.care_team (user_id, patient_id);
CREATE INDEX care_team_patient_hospital_idx ON public.care_team (patient_id, hospital_id);
CREATE INDEX care_team_hospital_idx ON public.care_team (hospital_id);
CREATE INDEX care_items_plan_idx ON public.care_items (care_plan_id);
CREATE INDEX care_items_hospital_patient_idx ON public.care_items (hospital_id, patient_id);
CREATE INDEX care_items_patient_status_idx ON public.care_items (patient_id, status);
CREATE INDEX care_items_module_idx ON public.care_items (module_id);
CREATE INDEX care_item_schedules_item_idx ON public.care_item_schedules (care_item_id);
CREATE INDEX care_item_schedules_hospital_patient_idx ON public.care_item_schedules (hospital_id, patient_id);
CREATE INDEX care_item_logs_item_scheduled_idx ON public.care_item_logs (care_item_id, scheduled_for DESC);
CREATE INDEX care_item_logs_schedule_idx ON public.care_item_logs (schedule_id);
CREATE INDEX care_item_logs_hospital_patient_idx ON public.care_item_logs (hospital_id, patient_id);
CREATE INDEX care_item_logs_patient_created_idx ON public.care_item_logs (patient_id, created_at DESC);
CREATE INDEX care_plan_templates_hospital_idx ON public.care_plan_templates (hospital_id);
CREATE INDEX care_plan_template_items_template_idx ON public.care_plan_template_items (template_id, sort_order);
CREATE INDEX care_plan_template_items_module_idx ON public.care_plan_template_items (module_id);
CREATE INDEX patient_checkins_plan_idx ON public.patient_checkins (care_plan_id);
CREATE INDEX patient_checkins_hospital_patient_idx ON public.patient_checkins (hospital_id, patient_id);
CREATE INDEX patient_checkins_patient_due_idx ON public.patient_checkins (patient_id, due_date);
CREATE INDEX incident_reports_plan_idx ON public.incident_reports (care_plan_id);
CREATE INDEX incident_reports_hospital_patient_idx ON public.incident_reports (hospital_id, patient_id);
CREATE INDEX incident_reports_patient_started_idx ON public.incident_reports (patient_id, started_at DESC);
CREATE INDEX consents_user_idx ON public.consents (user_id, accepted_at DESC);
CREATE INDEX consents_hospital_idx ON public.consents (hospital_id);
CREATE INDEX push_subscriptions_user_idx ON public.push_subscriptions (user_id, is_active);
CREATE INDEX guides_hospital_idx ON public.guides (hospital_id);
CREATE INDEX guides_module_idx ON public.guides (module_id);
CREATE UNIQUE INDEX guides_hospital_slug_unique ON public.guides (COALESCE(hospital_id, '00000000-0000-0000-0000-000000000000'::uuid), slug);
CREATE INDEX guide_steps_guide_idx ON public.guide_steps (guide_id, step_order);

CREATE OR REPLACE FUNCTION public.set_audit_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := COALESCE(NEW.created_at, now());
    IF auth.uid() IS NOT NULL THEN
      NEW.created_by := auth.uid();
    END IF;
  ELSE
    NEW.created_at := OLD.created_at;
    NEW.created_by := OLD.created_by;
  END IF;

  NEW.updated_at := now();
  IF auth.uid() IS NOT NULL THEN
    NEW.updated_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_audit_fields() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_audit_fields() TO service_role;

CREATE OR REPLACE FUNCTION public.validate_care_plan_patient()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = NEW.patient_id AND p.hospital_id = NEW.hospital_id
  ) THEN
    RAISE EXCEPTION 'O paciente não está vinculado ao hospital informado';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_care_plan_patient() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_care_plan_patient() TO service_role;

CREATE OR REPLACE FUNCTION public.sync_care_item_from_plan()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  SELECT cp.patient_id, cp.hospital_id
  INTO NEW.patient_id, NEW.hospital_id
  FROM public.care_plans cp
  WHERE cp.id = NEW.care_plan_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Plano de cuidados não encontrado';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_care_item_from_plan() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_care_item_from_plan() TO service_role;

CREATE OR REPLACE FUNCTION public.sync_schedule_from_item()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  SELECT ci.patient_id, ci.hospital_id
  INTO NEW.patient_id, NEW.hospital_id
  FROM public.care_items ci
  WHERE ci.id = NEW.care_item_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item de cuidado não encontrado';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_schedule_from_item() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_schedule_from_item() TO service_role;

CREATE OR REPLACE FUNCTION public.sync_log_from_item()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  SELECT ci.patient_id, ci.hospital_id
  INTO NEW.patient_id, NEW.hospital_id
  FROM public.care_items ci
  WHERE ci.id = NEW.care_item_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item de cuidado não encontrado';
  END IF;

  IF NEW.schedule_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.care_item_schedules s
    WHERE s.id = NEW.schedule_id AND s.care_item_id = NEW.care_item_id
  ) THEN
    RAISE EXCEPTION 'O horário não pertence ao item de cuidado';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_log_from_item() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_log_from_item() TO service_role;

CREATE OR REPLACE FUNCTION public.sync_checkin_from_plan()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_discharge_date date;
BEGIN
  SELECT cp.patient_id, cp.hospital_id, cp.discharge_date
  INTO NEW.patient_id, NEW.hospital_id, v_discharge_date
  FROM public.care_plans cp
  WHERE cp.id = NEW.care_plan_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Plano de cuidados não encontrado';
  END IF;

  NEW.due_date := v_discharge_date + NEW.checkin_day;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_checkin_from_plan() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_checkin_from_plan() TO service_role;

CREATE OR REPLACE FUNCTION public.sync_incident_patient()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF NEW.care_plan_id IS NOT NULL THEN
    SELECT cp.patient_id, cp.hospital_id
    INTO NEW.patient_id, NEW.hospital_id
    FROM public.care_plans cp
    WHERE cp.id = NEW.care_plan_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Plano de cuidados não encontrado';
    END IF;
  ELSIF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = NEW.patient_id AND p.hospital_id = NEW.hospital_id
  ) THEN
    RAISE EXCEPTION 'O paciente não está vinculado ao hospital informado';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_incident_patient() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_incident_patient() TO service_role;

CREATE OR REPLACE FUNCTION public.sync_consent_hospital()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_hospital_id uuid;
BEGIN
  SELECT p.hospital_id INTO v_hospital_id
  FROM public.profiles p
  WHERE p.user_id = NEW.user_id;

  NEW.hospital_id := v_hospital_id;
  NEW.created_at := COALESCE(NEW.created_at, now());
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_consent_hospital() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_consent_hospital() TO service_role;

CREATE OR REPLACE FUNCTION public.can_access_patient_care(_patient_id uuid, _hospital_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = _patient_id AND p.hospital_id = _hospital_id
  ) AND (
    (select auth.uid()) = _patient_id
    OR EXISTS (
      SELECT 1 FROM public.care_team ct
      WHERE ct.patient_id = _patient_id
        AND ct.hospital_id = _hospital_id
        AND ct.user_id = (select auth.uid())
    )
    OR public.is_hospital_admin_of(_hospital_id)
  )
$$;
REVOKE ALL ON FUNCTION public.can_access_patient_care(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_patient_care(uuid, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_access_hospital_content(_hospital_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT public.is_hospital_admin_of(_hospital_id)
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = (select auth.uid()) AND p.hospital_id = _hospital_id
    )
    OR EXISTS (
      SELECT 1
      FROM public.care_team ct
      JOIN public.profiles p ON p.user_id = ct.patient_id
      WHERE ct.user_id = (select auth.uid()) AND p.hospital_id = _hospital_id
    )
$$;
REVOKE ALL ON FUNCTION public.can_access_hospital_content(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_hospital_content(uuid) TO authenticated, service_role;

CREATE TRIGGER care_team_audit BEFORE INSERT OR UPDATE ON public.care_team FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER care_plans_audit BEFORE INSERT OR UPDATE ON public.care_plans FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER care_plans_validate_patient BEFORE INSERT OR UPDATE ON public.care_plans FOR EACH ROW EXECUTE FUNCTION public.validate_care_plan_patient();
CREATE TRIGGER care_items_audit BEFORE INSERT OR UPDATE ON public.care_items FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER care_items_sync_plan BEFORE INSERT OR UPDATE ON public.care_items FOR EACH ROW EXECUTE FUNCTION public.sync_care_item_from_plan();
CREATE TRIGGER care_item_schedules_audit BEFORE INSERT OR UPDATE ON public.care_item_schedules FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER care_item_schedules_sync_item BEFORE INSERT OR UPDATE ON public.care_item_schedules FOR EACH ROW EXECUTE FUNCTION public.sync_schedule_from_item();
CREATE TRIGGER care_item_logs_audit BEFORE INSERT OR UPDATE ON public.care_item_logs FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER care_item_logs_sync_item BEFORE INSERT OR UPDATE ON public.care_item_logs FOR EACH ROW EXECUTE FUNCTION public.sync_log_from_item();
CREATE TRIGGER care_plan_templates_audit BEFORE INSERT OR UPDATE ON public.care_plan_templates FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER care_plan_template_items_audit BEFORE INSERT OR UPDATE ON public.care_plan_template_items FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER patient_checkins_audit BEFORE INSERT OR UPDATE ON public.patient_checkins FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER patient_checkins_sync_plan BEFORE INSERT OR UPDATE ON public.patient_checkins FOR EACH ROW EXECUTE FUNCTION public.sync_checkin_from_plan();
CREATE TRIGGER incident_reports_audit BEFORE INSERT OR UPDATE ON public.incident_reports FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER incident_reports_sync_patient BEFORE INSERT OR UPDATE ON public.incident_reports FOR EACH ROW EXECUTE FUNCTION public.sync_incident_patient();
CREATE TRIGGER consents_sync_hospital BEFORE INSERT OR UPDATE ON public.consents FOR EACH ROW EXECUTE FUNCTION public.sync_consent_hospital();
CREATE TRIGGER guides_audit BEFORE INSERT OR UPDATE ON public.guides FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();
CREATE TRIGGER guide_steps_audit BEFORE INSERT OR UPDATE ON public.guide_steps FOR EACH ROW EXECUTE FUNCTION public.set_audit_fields();

CREATE POLICY care_plans_select ON public.care_plans FOR SELECT TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY care_plans_insert_admin ON public.care_plans FOR INSERT TO authenticated
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)));
CREATE POLICY care_plans_update_admin ON public.care_plans FOR UPDATE TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)))
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)));

CREATE POLICY care_items_select ON public.care_items FOR SELECT TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY care_items_insert_admin ON public.care_items FOR INSERT TO authenticated
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)));
CREATE POLICY care_items_update_admin ON public.care_items FOR UPDATE TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)))
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)));

CREATE POLICY care_item_schedules_select ON public.care_item_schedules FOR SELECT TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY care_item_schedules_insert_admin ON public.care_item_schedules FOR INSERT TO authenticated
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)));
CREATE POLICY care_item_schedules_update_admin ON public.care_item_schedules FOR UPDATE TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)))
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)));

CREATE POLICY care_item_logs_select ON public.care_item_logs FOR SELECT TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY care_item_logs_insert_linked_users ON public.care_item_logs FOR INSERT TO authenticated
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)));

CREATE POLICY care_team_select ON public.care_team FOR SELECT TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY care_team_insert_patient_or_admin ON public.care_team FOR INSERT TO authenticated
  WITH CHECK (
    (select public.can_access_patient_care(patient_id, hospital_id))
    AND ((select auth.uid()) = patient_id OR (select public.is_hospital_admin_of(hospital_id)))
    AND invited_by = (select auth.uid())
  );
CREATE POLICY care_team_delete_patient_or_admin ON public.care_team FOR DELETE TO authenticated
  USING (
    (select public.can_access_patient_care(patient_id, hospital_id))
    AND ((select auth.uid()) = patient_id OR (select public.is_hospital_admin_of(hospital_id)))
  );

CREATE POLICY care_plan_templates_select_admin ON public.care_plan_templates FOR SELECT TO authenticated
  USING ((select public.is_hospital_admin_of(hospital_id)));
CREATE POLICY care_plan_templates_insert_admin ON public.care_plan_templates FOR INSERT TO authenticated
  WITH CHECK ((select public.is_hospital_admin_of(hospital_id)));
CREATE POLICY care_plan_templates_update_admin ON public.care_plan_templates FOR UPDATE TO authenticated
  USING ((select public.is_hospital_admin_of(hospital_id)))
  WITH CHECK ((select public.is_hospital_admin_of(hospital_id)));
CREATE POLICY care_plan_templates_delete_admin ON public.care_plan_templates FOR DELETE TO authenticated
  USING ((select public.is_hospital_admin_of(hospital_id)));

CREATE POLICY care_plan_template_items_select_admin ON public.care_plan_template_items FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.care_plan_templates t
    WHERE t.id = template_id AND (select public.is_hospital_admin_of(t.hospital_id))
  ));
CREATE POLICY care_plan_template_items_insert_admin ON public.care_plan_template_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.care_plan_templates t
    WHERE t.id = template_id AND (select public.is_hospital_admin_of(t.hospital_id))
  ));
CREATE POLICY care_plan_template_items_update_admin ON public.care_plan_template_items FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.care_plan_templates t
    WHERE t.id = template_id AND (select public.is_hospital_admin_of(t.hospital_id))
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.care_plan_templates t
    WHERE t.id = template_id AND (select public.is_hospital_admin_of(t.hospital_id))
  ));
CREATE POLICY care_plan_template_items_delete_admin ON public.care_plan_template_items FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.care_plan_templates t
    WHERE t.id = template_id AND (select public.is_hospital_admin_of(t.hospital_id))
  ));

CREATE POLICY patient_checkins_select ON public.patient_checkins FOR SELECT TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY patient_checkins_insert_linked_users ON public.patient_checkins FOR INSERT TO authenticated
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY patient_checkins_update_linked_users ON public.patient_checkins FOR UPDATE TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)))
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)));

CREATE POLICY incident_reports_select ON public.incident_reports FOR SELECT TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY incident_reports_insert_linked_users ON public.incident_reports FOR INSERT TO authenticated
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)));
CREATE POLICY incident_reports_update_admin ON public.incident_reports FOR UPDATE TO authenticated
  USING ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)))
  WITH CHECK ((select public.can_access_patient_care(patient_id, hospital_id)) AND (select public.is_hospital_admin_of(hospital_id)));

CREATE POLICY consents_select_owner_or_admin ON public.consents FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (hospital_id IS NOT NULL AND (select public.is_hospital_admin_of(hospital_id))));
CREATE POLICY consents_insert_owner ON public.consents FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY push_subscriptions_select_owner ON public.push_subscriptions FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY push_subscriptions_insert_owner ON public.push_subscriptions FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY push_subscriptions_update_owner ON public.push_subscriptions FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY push_subscriptions_delete_owner ON public.push_subscriptions FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY guides_select ON public.guides FOR SELECT TO authenticated
  USING (
    (is_active AND (hospital_id IS NULL OR (select public.can_access_hospital_content(hospital_id))))
    OR (hospital_id IS NOT NULL AND (select public.is_hospital_admin_of(hospital_id)))
  );
CREATE POLICY guides_insert_admin ON public.guides FOR INSERT TO authenticated
  WITH CHECK (hospital_id IS NOT NULL AND (select public.is_hospital_admin_of(hospital_id)));
CREATE POLICY guides_update_admin ON public.guides FOR UPDATE TO authenticated
  USING (hospital_id IS NOT NULL AND (select public.is_hospital_admin_of(hospital_id)))
  WITH CHECK (hospital_id IS NOT NULL AND (select public.is_hospital_admin_of(hospital_id)));
CREATE POLICY guides_delete_admin ON public.guides FOR DELETE TO authenticated
  USING (hospital_id IS NOT NULL AND (select public.is_hospital_admin_of(hospital_id)));

CREATE POLICY guide_steps_select ON public.guide_steps FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.guides g WHERE g.id = guide_steps.guide_id));
CREATE POLICY guide_steps_insert_admin ON public.guide_steps FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.guides g
    WHERE g.id = guide_steps.guide_id
      AND g.hospital_id IS NOT NULL
      AND (select public.is_hospital_admin_of(g.hospital_id))
  ));
CREATE POLICY guide_steps_update_admin ON public.guide_steps FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.guides g
    WHERE g.id = guide_steps.guide_id
      AND g.hospital_id IS NOT NULL
      AND (select public.is_hospital_admin_of(g.hospital_id))
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.guides g
    WHERE g.id = guide_steps.guide_id
      AND g.hospital_id IS NOT NULL
      AND (select public.is_hospital_admin_of(g.hospital_id))
  ));
CREATE POLICY guide_steps_delete_admin ON public.guide_steps FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.guides g
    WHERE g.id = guide_steps.guide_id
      AND g.hospital_id IS NOT NULL
      AND (select public.is_hospital_admin_of(g.hospital_id))
  ));

INSERT INTO public.guides (slug, title, module_id, content_type, responsible, version, is_active)
SELECT v.slug, v.title, tm.id, 'guide', 'Equipe ProAlta', 1, true
FROM (VALUES
  ('nasogastrica', 'Sonda Nasogástrica', 'nutricao-enteral'),
  ('nasoenteral', 'Sonda Nasoenteral', 'nutricao-enteral'),
  ('gastrostomia', 'Gastrostomia', 'nutricao-enteral'),
  ('jejunostomia', 'Jejunostomia', 'nutricao-enteral'),
  ('ostomia', 'Cuidados com Ostomia', 'ostomia'),
  ('traqueostomia', 'Cuidados com Traqueostomia', 'traqueostomia'),
  ('dialise', 'Cuidados com Diálise / Cateter', 'dialise'),
  ('curativos', 'Troca de Curativos', 'curativos')
) AS v(slug, title, module_slug)
JOIN public.therapy_modules tm ON tm.slug = v.module_slug
ON CONFLICT DO NOTHING;

INSERT INTO public.guide_steps (guide_id, step_order, title, instruction)
SELECT g.id, v.step_order, v.title, v.instruction
FROM public.guides g
JOIN (VALUES
  ('nasogastrica', 1, 'Higiene das Mãos', 'Lave bem as mãos com água e sabão antes de manipular a sonda. Seque com papel toalha limpo.'),
  ('nasogastrica', 2, 'Verificar Posição', 'Verifique se a marcação da sonda está no mesmo local. Se houver mudança, não administre a dieta e procure orientação.'),
  ('nasogastrica', 3, 'Preparo da Dieta', 'Prepare a dieta conforme orientação da nutricionista. Verifique a temperatura — deve estar em temperatura ambiente.'),
  ('nasogastrica', 4, 'Administração', 'Conecte a seringa ou equipo à sonda. Administre lentamente, conforme orientado. Mantenha o paciente sentado ou com cabeceira elevada.'),
  ('nasogastrica', 5, 'Limpeza da Sonda', 'Após a dieta, injete 20 a 40 ml de água filtrada pela sonda para limpeza. Feche a sonda após a lavagem.'),
  ('nasogastrica', 6, 'Cuidados com a Pele', 'Limpe a região ao redor do nariz com gaze umedecida. Troque a fixação da sonda se estiver solta ou suja.'),
  ('nasoenteral', 1, 'Higiene das Mãos', 'Lave as mãos com água e sabão antes de qualquer manipulação.'),
  ('nasoenteral', 2, 'Verificar Fixação', 'Confira se a sonda está bem fixada e se a marcação está no mesmo local.'),
  ('nasoenteral', 3, 'Preparo da Dieta', 'Siga rigorosamente a prescrição do nutricionista para tipo e volume da dieta.'),
  ('nasoenteral', 4, 'Infusão', 'Administre a dieta com o paciente sentado ou com cabeceira elevada a pelo menos 30°.'),
  ('nasoenteral', 5, 'Lavagem', 'Lave a sonda com 20-40 ml de água filtrada antes e após cada dieta e medicação.'),
  ('gastrostomia', 1, 'Higiene', 'Lave as mãos. Limpe ao redor do estoma com gaze e soro fisiológico ou água e sabão neutro.'),
  ('gastrostomia', 2, 'Verificar o Estoma', 'Observe se há vermelhidão, inchaço, secreção ou dor ao redor do estoma. Informe a equipe se houver alterações.'),
  ('gastrostomia', 3, 'Administrar Dieta', 'Conecte o equipo, administre lentamente. Mantenha o paciente sentado durante e 30 minutos após.'),
  ('gastrostomia', 4, 'Lavagem', 'Lave com 20-40 ml de água filtrada após cada uso.'),
  ('gastrostomia', 5, 'Curativo', 'Mantenha o curativo limpo e seco. Troque diariamente ou quando sujo.'),
  ('jejunostomia', 1, 'Higiene', 'Higienize as mãos antes de manipular a sonda ou o estoma.'),
  ('jejunostomia', 2, 'Cuidados com o Estoma', 'Limpe a pele ao redor com gaze e soro. Observe sinais de irritação.'),
  ('jejunostomia', 3, 'Dieta Lenta', 'A dieta deve ser administrada lentamente, em gotejamento contínuo ou conforme orientação.'),
  ('jejunostomia', 4, 'Lavagem', 'Lave a sonda com água filtrada antes e após cada uso.'),
  ('jejunostomia', 5, 'Atenção', 'Nunca administre medicamentos sem orientação. Procure a equipe em caso de dor ou vazamento.'),
  ('ostomia', 1, 'Higiene das Mãos', 'Lave as mãos com água e sabão antes de tocar na bolsa ou no estoma.'),
  ('ostomia', 2, 'Avaliação do Estoma', 'Observe cor (deve ser rosado/vermelho vivo), umidade e ausência de sangramento anormal.'),
  ('ostomia', 3, 'Troca da Bolsa', 'Retire a bolsa suavemente, empurrando a pele para baixo. Limpe com água morna e sabão neutro, sem esfregar.'),
  ('ostomia', 4, 'Proteção da Pele', 'Seque bem a região. Recorte a placa no tamanho exato do estoma para evitar irritação.'),
  ('ostomia', 5, 'Fixação', 'Aplique a nova placa/bolsa pressionando suavemente por alguns segundos. Verifique se ficou bem aderida.'),
  ('ostomia', 6, 'Sinais de Alerta', 'Procure a equipe em caso de sangramento, mudança de cor do estoma, dor intensa ou vazamento persistente.'),
  ('traqueostomia', 1, 'Higiene das Mãos', 'Lave bem as mãos antes de manipular a cânula ou realizar aspiração.'),
  ('traqueostomia', 2, 'Aspiração', 'Utilize sonda estéril, aspire por no máximo 10-15 segundos, respeitando o intervalo entre as aspirações.'),
  ('traqueostomia', 3, 'Umidificação', 'Mantenha o ar úmido para evitar ressecamento das secreções. Use nebulização conforme orientado.'),
  ('traqueostomia', 4, 'Limpeza do Estoma', 'Limpe a pele ao redor da traqueostomia com soro fisiológico e gaze estéril. Troque o cadarço de fixação diariamente.'),
  ('traqueostomia', 5, 'Sinais de Alerta', 'Procure atendimento em caso de dificuldade respiratória, sangramento, secreção com odor forte ou febre.'),
  ('dialise', 1, 'Higiene das Mãos', 'Sempre lave as mãos e use máscara ao manipular o cateter.'),
  ('dialise', 2, 'Inspeção Diária', 'Observe o local de inserção do cateter — sinais de vermelhidão, calor, dor ou secreção devem ser comunicados.'),
  ('dialise', 3, 'Curativo', 'Mantenha o curativo seco e íntegro. Troque conforme orientação da equipe.'),
  ('dialise', 4, 'Cuidados com o Banho', 'Proteja o cateter durante o banho com filme plástico. Não mergulhe em banheira ou piscina.'),
  ('dialise', 5, 'Sinais de Alerta', 'Febre, calafrios, dor ou saída do cateter — procure atendimento imediato.'),
  ('curativos', 1, 'Higiene das Mãos', 'Lave as mãos e utilize luvas descartáveis.'),
  ('curativos', 2, 'Remoção do Curativo', 'Retire o curativo antigo com cuidado. Se estiver aderido, umedeça com soro fisiológico.'),
  ('curativos', 3, 'Limpeza', 'Limpe a ferida com soro fisiológico do centro para as bordas, com gaze estéril.'),
  ('curativos', 4, 'Aplicação', 'Aplique o produto/cobertura conforme prescrição. Cubra com gaze e fixe com fita adesiva.'),
  ('curativos', 5, 'Observação', 'Anote aspecto da ferida (cor, exsudato, odor). Comunique a equipe em caso de piora.')
) AS v(slug, step_order, title, instruction) ON v.slug = g.slug
WHERE g.hospital_id IS NULL AND g.content_type = 'guide'
ON CONFLICT (guide_id, step_order) DO NOTHING;

INSERT INTO public.guides (slug, title, module_id, content_type, responsible, version, is_active)
SELECT v.slug, v.title, tm.id, 'checklist', 'Equipe ProAlta', 1, true
FROM (VALUES
  ('checklist-nutricao-enteral', 'Checklist Diário — Nutrição Enteral', 'nutricao-enteral'),
  ('checklist-ostomia', 'Checklist Diário — Ostomia', 'ostomia'),
  ('checklist-traqueostomia', 'Checklist Diário — Traqueostomia', 'traqueostomia'),
  ('checklist-dialise', 'Checklist Diário — Diálise', 'dialise'),
  ('checklist-curativos', 'Checklist Diário — Curativos', 'curativos')
) AS v(slug, title, module_slug)
JOIN public.therapy_modules tm ON tm.slug = v.module_slug
ON CONFLICT DO NOTHING;

INSERT INTO public.guides (slug, title, module_id, content_type, responsible, version, is_active)
VALUES ('checklist-geral', 'Checklist Diário — Cuidados Gerais', NULL, 'checklist', 'Equipe ProAlta', 1, true)
ON CONFLICT DO NOTHING;

INSERT INTO public.guide_steps (guide_id, step_order, title, instruction)
SELECT g.id, v.step_order, v.title, v.instruction
FROM public.guides g
JOIN (VALUES
  ('checklist-geral', 1, 'Cuidado 1', 'Lavei as mãos antes de manipular a sonda/estoma'),
  ('checklist-geral', 2, 'Cuidado 2', 'Verifiquei se há sinais de vermelhidão ou vazamento'),
  ('checklist-geral', 3, 'Cuidado 3', 'Guardei os materiais em local limpo e seco'),
  ('checklist-nutricao-enteral', 1, 'Cuidado 1', 'Verifiquei a posição/marcação da sonda'),
  ('checklist-nutricao-enteral', 2, 'Cuidado 2', 'Preparei a dieta conforme orientação'),
  ('checklist-nutricao-enteral', 3, 'Cuidado 3', 'Mantive o paciente sentado ou com cabeceira elevada'),
  ('checklist-nutricao-enteral', 4, 'Cuidado 4', 'Administrei a dieta lentamente'),
  ('checklist-nutricao-enteral', 5, 'Cuidado 5', 'Lavei a sonda com água filtrada após o uso'),
  ('checklist-nutricao-enteral', 6, 'Cuidado 6', 'Limpei a pele ao redor da sonda/estoma'),
  ('checklist-ostomia', 1, 'Cuidado 1', 'Limpei a pele ao redor da sonda/estoma'),
  ('checklist-ostomia', 2, 'Cuidado 2', 'Troquei a bolsa de ostomia conforme orientado'),
  ('checklist-ostomia', 3, 'Cuidado 3', 'Verifiquei a pele ao redor do estoma da ostomia'),
  ('checklist-traqueostomia', 1, 'Cuidado 1', 'Realizei a aspiração de traqueostomia com técnica limpa'),
  ('checklist-traqueostomia', 2, 'Cuidado 2', 'Umidifiquei a cânula de traqueostomia'),
  ('checklist-dialise', 1, 'Cuidado 1', 'Higienizei o local de inserção do cateter de diálise'),
  ('checklist-curativos', 1, 'Cuidado 1', 'Troquei o curativo conforme orientação')
) AS v(slug, step_order, title, instruction) ON v.slug = g.slug
WHERE g.hospital_id IS NULL AND g.content_type = 'checklist'
ON CONFLICT (guide_id, step_order) DO NOTHING;
