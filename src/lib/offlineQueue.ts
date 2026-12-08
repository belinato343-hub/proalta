/**
 * Fila offline só para confirmações "Feito".
 * Guarda apenas ids e horários (sem textos clínicos) e envia ao voltar a conexão.
 */
import { supabase } from "@/integrations/supabase/client";

const KEY = "proalta:pending-done";
export interface PendingDone {
  care_item_id: string;
  schedule_id: string | null;
  patient_id: string;
  hospital_id: string;
  scheduled_for: string;
  actual_at: string;
}

export const readQueue = (): PendingDone[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
};
const writeQueue = (q: PendingDone[]) => localStorage.setItem(KEY, JSON.stringify(q));

export const enqueueDone = (entry: PendingDone) => {
  const q = readQueue().filter((e) => !(e.care_item_id === entry.care_item_id && e.scheduled_for === entry.scheduled_for));
  writeQueue([...q, entry]);
};

/** Envia pendências; duplicidades (já registradas) são descartadas. Retorna quantas foram sincronizadas. */
export const flushQueue = async (): Promise<number> => {
  const q = readQueue();
  if (q.length === 0 || !navigator.onLine) return 0;
  const remaining: PendingDone[] = [];
  let sent = 0;
  for (const e of q) {
    const { error } = await supabase.from("care_item_logs").insert({ ...e, status: "feito" });
    if (!error || error.code === "23505") sent++;
    else remaining.push(e);
  }
  writeQueue(remaining);
  return sent;
};

export const clearQueue = () => localStorage.removeItem(KEY);
