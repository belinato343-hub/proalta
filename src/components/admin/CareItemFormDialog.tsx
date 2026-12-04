/** Formulário em duas etapas para prescrever e revisar um item do plano. */

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/sonner";
import { formatDateBR, formatScheduleWeekdays, ITEM_TYPE_LABELS, normalizeFixedTime, WEEKDAYS } from "@/lib/carePlan";

export type CareItem = Tables<"care_items">;
export type CareSchedule = Tables<"care_item_schedules">;
export type TherapyOption = { id: string; name: string };

export interface ScheduleDraft {
  id?: string;
  mode: "fixed" | "interval";
  fixedTime: string;
  intervalHours: string;
  weekdays: number[];
}

export interface CareItemDraft {
  id?: string;
  item_type: CareItem["item_type"];
  title: string;
  dose: string;
  route: string;
  location: string;
  material: string;
  instructions: string;
  warning_signs: string;
  start_date: string;
  end_date: string;
  continuous_use: boolean;
  module_id: string;
  schedules: ScheduleDraft[];
}

const blankSchedule = (): ScheduleDraft => ({
  mode: "fixed",
  fixedTime: "08:00",
  intervalHours: "8",
  weekdays: [0, 1, 2, 3, 4, 5, 6],
});

export const blankCareItem = (startDate: string): CareItemDraft => ({
  item_type: "medicamento",
  title: "",
  dose: "",
  route: "",
  location: "",
  material: "",
  instructions: "",
  warning_signs: "",
  start_date: startDate,
  end_date: startDate,
  continuous_use: false,
  module_id: "none",
  schedules: [blankSchedule()],
});

export const draftFromItem = (item: CareItem, schedules: CareSchedule[], duplicate = false): CareItemDraft => ({
  id: duplicate ? undefined : item.id,
  item_type: item.item_type,
  title: duplicate ? `${item.title} (cópia)` : item.title,
  dose: item.dose ?? "",
  route: item.route ?? "",
  location: item.location ?? "",
  material: item.material ?? "",
  instructions: item.instructions ?? "",
  warning_signs: item.warning_signs ?? "",
  start_date: item.start_date,
  end_date: item.end_date ?? item.start_date,
  continuous_use: item.continuous_use,
  module_id: item.module_id ?? "none",
  schedules: schedules.filter((schedule) => schedule.is_active).map((schedule) => ({
    id: duplicate ? undefined : schedule.id,
    mode: schedule.fixed_time ? "fixed" : "interval",
    fixedTime: schedule.fixed_time?.slice(0, 5) ?? "08:00",
    intervalHours: String(schedule.interval_hours ?? 8),
    weekdays: schedule.weekdays,
  })),
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: CareItemDraft;
  onDraftChange: (draft: CareItemDraft) => void;
  carePlanId: string;
  patientId: string;
  hospitalId: string;
  modules: TherapyOption[];
  onSaved: () => Promise<void>;
}

const CareItemFormDialog = ({ open, onOpenChange, draft, onDraftChange, carePlanId, patientId, hospitalId, modules, onSaved }: Props) => {
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) setReviewing(false);
  }, [open]);

  const update = <K extends keyof CareItemDraft>(key: K, value: CareItemDraft[K]) => {
    onDraftChange({ ...draft, [key]: value });
  };

  const updateSchedule = (index: number, value: Partial<ScheduleDraft>) => {
    const schedules = draft.schedules.map((schedule, i) => i === index ? { ...schedule, ...value } : schedule);
    update("schedules", schedules);
  };

  const validate = (): string | null => {
    if (!draft.title.trim()) return "Informe o título do cuidado";
    if (!draft.start_date) return "Informe a data de início";
    if (!draft.continuous_use && !draft.end_date) return "Informe a data final ou marque uso contínuo";
    if (!draft.continuous_use && draft.end_date < draft.start_date) return "A data final não pode ser anterior ao início";
    const needsSchedule = !["retorno_consulta", "exame"].includes(draft.item_type);
    if (needsSchedule && draft.schedules.length === 0) return "Adicione pelo menos um horário";
    for (const schedule of draft.schedules) {
      if (schedule.weekdays.length === 0) return "Selecione os dias da semana de cada horário";
      if (schedule.mode === "fixed") {
        try { normalizeFixedTime(schedule.fixedTime); } catch { return "Informe um horário válido"; }
      } else if (!Number.isInteger(Number(schedule.intervalHours)) || Number(schedule.intervalHours) < 1) {
        return "O intervalo deve ser de pelo menos 1 hora";
      }
    }
    return null;
  };

  const goToReview = () => {
    const error = validate();
    if (error) return toast.error(error);
    setReviewing(true);
  };

  const summary = useMemo(() => draft.schedules.map((schedule) => ({
    time: schedule.mode === "fixed" ? schedule.fixedTime : `A cada ${schedule.intervalHours} horas`,
    days: formatScheduleWeekdays(schedule.weekdays),
  })), [draft.schedules]);

  const save = async () => {
    const error = validate();
    if (error) return toast.error(error);
    setSaving(true);
    const payload = {
      care_plan_id: carePlanId,
      patient_id: patientId,
      hospital_id: hospitalId,
      item_type: draft.item_type,
      title: draft.title.trim(),
      dose: draft.item_type === "medicamento" ? draft.dose.trim() || null : null,
      route: draft.item_type === "medicamento" ? draft.route.trim() || null : null,
      location: ["curativo", "retorno_consulta", "exame"].includes(draft.item_type) ? draft.location.trim() || null : null,
      material: draft.item_type === "curativo" ? draft.material.trim() || null : null,
      instructions: draft.instructions.trim() || null,
      warning_signs: draft.warning_signs.trim() || null,
      start_date: draft.start_date,
      end_date: draft.continuous_use ? null : draft.end_date,
      continuous_use: draft.continuous_use,
      module_id: draft.module_id === "none" ? null : draft.module_id,
      status: "ativo" as const,
    };

    let itemId = draft.id;
    if (itemId) {
      const { error: updateError } = await supabase.from("care_items").update(payload).eq("id", itemId);
      if (updateError) {
        toast.error("Não foi possível salvar o cuidado", { description: updateError.message });
        setSaving(false);
        return;
      }
    } else {
      const { data, error: insertError } = await supabase.from("care_items").insert(payload).select("id").single();
      if (insertError || !data) {
        toast.error("Não foi possível criar o cuidado", { description: insertError?.message });
        setSaving(false);
        return;
      }
      itemId = data.id;
    }

    const { data: existing } = await supabase.from("care_item_schedules").select("id").eq("care_item_id", itemId);
    const keptIds = new Set(draft.schedules.flatMap((schedule) => schedule.id ? [schedule.id] : []));
    const deactivateIds = (existing ?? []).filter((schedule) => !keptIds.has(schedule.id)).map((schedule) => schedule.id);
    if (deactivateIds.length) {
      const { error: deactivateError } = await supabase.from("care_item_schedules").update({ is_active: false }).in("id", deactivateIds);
      if (deactivateError) {
        toast.error("O cuidado foi salvo, mas os horários antigos não foram desativados", { description: deactivateError.message });
        setSaving(false);
        return;
      }
    }

    for (const schedule of draft.schedules) {
      const schedulePayload = {
        care_item_id: itemId,
        patient_id: patientId,
        hospital_id: hospitalId,
        fixed_time: schedule.mode === "fixed" ? normalizeFixedTime(schedule.fixedTime) : null,
        interval_hours: schedule.mode === "interval" ? Number(schedule.intervalHours) : null,
        weekdays: schedule.weekdays,
        timezone: "America/Sao_Paulo",
        is_active: true,
      };
      const { error: scheduleError } = schedule.id
        ? await supabase.from("care_item_schedules").update(schedulePayload).eq("id", schedule.id)
        : await supabase.from("care_item_schedules").insert(schedulePayload);
      if (scheduleError) {
        toast.error("O cuidado foi salvo, mas um horário não foi gravado", { description: scheduleError.message });
        setSaving(false);
        return;
      }
    }

    toast.success(draft.id ? "Cuidado atualizado" : "Cuidado adicionado ao plano");
    setSaving(false);
    onOpenChange(false);
    await onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{reviewing ? "Revise antes de salvar" : draft.id ? "Editar cuidado" : "Novo cuidado"}</DialogTitle>
          <DialogDescription>Registre somente o que foi prescrito pela equipe.</DialogDescription>
        </DialogHeader>

        {!reviewing ? (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Tipo de cuidado</Label>
                <Select value={draft.item_type} onValueChange={(value) => update("item_type", value as CareItem["item_type"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(ITEM_TYPE_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Módulo de terapia (opcional)</Label>
                <Select value={draft.module_id} onValueChange={(value) => update("module_id", value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum módulo</SelectItem>
                    {modules.map((module) => <SelectItem key={module.id} value={module.id}>{module.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="care-title">Título *</Label>
              <Input id="care-title" value={draft.title} onChange={(event) => update("title", event.target.value)} placeholder={draft.item_type === "medicamento" ? "Nome do medicamento" : "Nome do cuidado"} />
            </div>

            {draft.item_type === "medicamento" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Dose prescrita</Label><Input value={draft.dose} onChange={(event) => update("dose", event.target.value)} placeholder="Exatamente como consta na prescrição" /></div>
                <div className="space-y-2"><Label>Via</Label><Input value={draft.route} onChange={(event) => update("route", event.target.value)} placeholder="Ex: oral" /></div>
              </div>
            )}
            {["curativo", "retorno_consulta", "exame"].includes(draft.item_type) && (
              <div className="space-y-2"><Label>Local</Label><Input value={draft.location} onChange={(event) => update("location", event.target.value)} placeholder={draft.item_type === "curativo" ? "Local do curativo" : "Local de atendimento"} /></div>
            )}
            {draft.item_type === "curativo" && (
              <div className="space-y-2"><Label>Materiais prescritos</Label><Textarea value={draft.material} onChange={(event) => update("material", event.target.value)} /></div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label>Data de início</Label><Input type="date" value={draft.start_date} onChange={(event) => update("start_date", event.target.value)} /></div>
              {!draft.continuous_use && <div className="space-y-2"><Label>Data final</Label><Input type="date" value={draft.end_date} min={draft.start_date} onChange={(event) => update("end_date", event.target.value)} /></div>}
            </div>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <Checkbox checked={draft.continuous_use} onCheckedChange={(checked) => update("continuous_use", checked === true)} /> Uso contínuo, sem data final
            </label>

            <div className="space-y-2"><Label>Instruções da equipe</Label><Textarea value={draft.instructions} onChange={(event) => update("instructions", event.target.value)} /></div>
            <div className="space-y-2"><Label>Sinais de alerta informados pela equipe</Label><Textarea value={draft.warning_signs} onChange={(event) => update("warning_signs", event.target.value)} /></div>

            <div className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex items-center justify-between">
                <div><h3 className="font-medium text-foreground">Horários</h3><p className="text-xs text-muted-foreground">Fuso: America/Sao_Paulo</p></div>
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => update("schedules", [...draft.schedules, blankSchedule()])}><Plus className="h-4 w-4" /> Adicionar</Button>
              </div>
              {draft.schedules.length === 0 && <p className="text-sm text-muted-foreground">Sem horários. Retornos e exames podem usar apenas a data.</p>}
              {draft.schedules.map((schedule, index) => (
                <div key={schedule.id ?? index} className="space-y-3 rounded-lg bg-muted/50 p-3">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="space-y-2">
                      <Label>Modo</Label>
                      <Select value={schedule.mode} onValueChange={(value) => updateSchedule(index, { mode: value as ScheduleDraft["mode"] })}>
                        <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="fixed">Horário fixo</SelectItem><SelectItem value="interval">A cada X horas</SelectItem></SelectContent>
                      </Select>
                    </div>
                    {schedule.mode === "fixed" ? (
                      <div className="space-y-2"><Label>Horário</Label><Input type="time" className="w-36" value={schedule.fixedTime} onChange={(event) => updateSchedule(index, { fixedTime: event.target.value })} /></div>
                    ) : (
                      <div className="space-y-2"><Label>Intervalo (horas)</Label><Input type="number" min="1" step="1" className="w-36" value={schedule.intervalHours} onChange={(event) => updateSchedule(index, { intervalHours: event.target.value })} /></div>
                    )}
                    <Button type="button" variant="ghost" size="icon" className="ml-auto text-destructive" onClick={() => update("schedules", draft.schedules.filter((_, i) => i !== index))} aria-label="Remover horário"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {WEEKDAYS.map((day) => {
                      const selected = schedule.weekdays.includes(day.value);
                      return <Button key={day.value} type="button" size="sm" variant={selected ? "default" : "outline"} onClick={() => updateSchedule(index, { weekdays: selected ? schedule.weekdays.filter((value) => value !== day.value) : [...schedule.weekdays, day.value].sort() })}>{day.short}</Button>;
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-5 text-sm">
            <div><span className="text-muted-foreground">Cuidado</span><p className="font-semibold text-foreground">{draft.title}</p><p>{ITEM_TYPE_LABELS[draft.item_type]}</p></div>
            {draft.dose && <div><span className="text-muted-foreground">Dose e via</span><p className="font-medium text-foreground">{draft.dose}{draft.route ? ` — ${draft.route}` : ""}</p></div>}
            {draft.location && <div><span className="text-muted-foreground">Local</span><p className="font-medium text-foreground">{draft.location}</p></div>}
            {draft.material && <div><span className="text-muted-foreground">Materiais</span><p className="font-medium text-foreground">{draft.material}</p></div>}
            <div><span className="text-muted-foreground">Período</span><p className="font-medium text-foreground">{formatDateBR(draft.start_date)} até {draft.continuous_use ? "uso contínuo" : formatDateBR(draft.end_date)}</p></div>
            <div><span className="text-muted-foreground">Horários</span>{summary.length ? <ul className="mt-1 list-disc pl-5 text-foreground">{summary.map((item, index) => <li key={index}>{item.time} — {item.days}</li>)}</ul> : <p>Sem horários</p>}</div>
            {draft.instructions && <div><span className="text-muted-foreground">Instruções</span><p className="whitespace-pre-wrap text-foreground">{draft.instructions}</p></div>}
            {draft.warning_signs && <div><span className="text-muted-foreground">Sinais de alerta</span><p className="whitespace-pre-wrap text-foreground">{draft.warning_signs}</p></div>}
          </div>
        )}

        <DialogFooter className="gap-2">
          {reviewing ? <Button variant="outline" onClick={() => setReviewing(false)}>Voltar e editar</Button> : <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>}
          {reviewing ? <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Confirmar e salvar"}</Button> : <Button onClick={goToReview}>Revisar cuidado</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CareItemFormDialog;
