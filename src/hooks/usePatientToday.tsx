/** Dados do plano de cuidados do paciente para a tela "Hoje". */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { TodayItem, TodayLog, TodaySchedule } from "@/lib/today";

export interface HospitalContact { hospital_id: string; name: string; contact_phone: string | null }

export const useHospitalContact = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["hospital-contact", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_my_hospital_contact");
      if (error) throw error;
      return ((data ?? [])[0] ?? null) as HospitalContact | null;
    },
  });
};

export const usePatientToday = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["patient-today", user?.id],
    enabled: !!user,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data: plan, error: planError } = await supabase.from("care_plans")
        .select("id, hospital_id").eq("patient_id", user!.id).eq("status", "ativo").maybeSingle();
      if (planError) throw planError;
      if (!plan) return { plan: null, items: [] as TodayItem[], schedules: [] as TodaySchedule[], logs: [] as TodayLog[] };
      const since = new Date(Date.now() - 3 * 86_400_000).toISOString();
      const [items, schedules, logs] = await Promise.all([
        supabase.from("care_items").select("id, item_type, title, dose, route, location, instructions, warning_signs, start_date, end_date, status").eq("care_plan_id", plan.id),
        supabase.from("care_item_schedules").select("id, care_item_id, fixed_time, interval_hours, weekdays, timezone, is_active").eq("patient_id", user!.id),
        supabase.from("care_item_logs").select("care_item_id, scheduled_for, status, actual_at").eq("patient_id", user!.id).gte("scheduled_for", since),
      ]);
      const err = items.error || schedules.error || logs.error;
      if (err) throw err;
      return { plan, items: items.data as TodayItem[], schedules: schedules.data as TodaySchedule[], logs: logs.data as TodayLog[] };
    },
  });
};
