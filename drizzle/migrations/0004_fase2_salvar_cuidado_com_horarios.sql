CREATE OR REPLACE FUNCTION public.save_care_item_with_schedules(_plan_id uuid, _item_id uuid, _item jsonb, _schedules jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
 v_plan public.care_plans%ROWTYPE;
 v_item public.care_items%ROWTYPE;
 v_id uuid;
 s jsonb;
BEGIN
 SELECT * INTO v_plan FROM public.care_plans WHERE id = _plan_id FOR UPDATE;
 IF NOT FOUND OR v_plan.status <> 'ativo' OR NOT public.is_hospital_admin_of(v_plan.hospital_id) THEN
  RAISE EXCEPTION 'Plano ativo não autorizado';
 END IF;
 IF jsonb_typeof(_item) IS DISTINCT FROM 'object' OR jsonb_typeof(_schedules) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Cuidado ou horários inválidos'; END IF;
 SELECT * INTO v_item FROM jsonb_populate_record(NULL::public.care_items, _item);
 IF v_item.item_type NOT IN ('retorno_consulta', 'exame') AND jsonb_array_length(_schedules) = 0 THEN RAISE EXCEPTION 'Informe ao menos um horário'; END IF;
 IF _item_id IS NOT NULL THEN
  UPDATE public.care_items SET item_type = v_item.item_type, title = v_item.title, dose = v_item.dose, route = v_item.route, location = v_item.location, material = v_item.material, instructions = v_item.instructions, warning_signs = v_item.warning_signs, start_date = v_item.start_date, end_date = v_item.end_date, continuous_use = v_item.continuous_use, module_id = v_item.module_id
  WHERE id = _item_id AND care_plan_id = _plan_id AND status = 'ativo' RETURNING id INTO v_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Cuidado ativo não encontrado neste plano'; END IF;
 ELSE
  INSERT INTO public.care_items(care_plan_id, patient_id, hospital_id, item_type, title, dose, route, location, material, instructions, warning_signs, start_date, end_date, continuous_use, module_id)
  VALUES (_plan_id, v_plan.patient_id, v_plan.hospital_id, v_item.item_type, v_item.title, v_item.dose, v_item.route, v_item.location, v_item.material, v_item.instructions, v_item.warning_signs, v_item.start_date, v_item.end_date, v_item.continuous_use, v_item.module_id) RETURNING id INTO v_id;
 END IF;
 UPDATE public.care_item_schedules SET is_active = false WHERE care_item_id = v_id AND is_active;
 FOR s IN SELECT value FROM jsonb_array_elements(_schedules) LOOP
  INSERT INTO public.care_item_schedules(care_item_id, patient_id, hospital_id, fixed_time, interval_hours, weekdays, timezone)
  VALUES(v_id, v_plan.patient_id, v_plan.hospital_id, (s->>'fixed_time')::time, (s->>'interval_hours')::integer, ARRAY(SELECT jsonb_array_elements_text(s->'weekdays')::smallint), 'America/Sao_Paulo');
 END LOOP;
 RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.save_care_item_with_schedules(uuid, uuid, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_care_item_with_schedules(uuid, uuid, jsonb, jsonb) TO authenticated, service_role;