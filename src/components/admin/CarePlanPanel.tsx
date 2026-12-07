/** Aba "Plano de cuidados" do prontuário administrativo. */

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ClipboardList, Copy, Pencil, Plus, Square } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import CareItemFormDialog, { blankCareItem, draftFromItem, type CareItem, type CareItemDraft, type CareSchedule, type TherapyOption } from "./CareItemFormDialog";
import { formatDateBR, formatScheduleWeekdays, getTemplateItemDates, ITEM_TYPE_LABELS } from "@/lib/carePlan";

type CarePlan = Tables<"care_plans">;
type Template = Pick<Tables<"care_plan_templates">, "id" | "name" | "discharge_type">;

const todayInSaoPaulo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

const CarePlanPanel = ({ patientId, hospitalId }: { patientId: string; hospitalId: string }) => {
  const [plan, setPlan] = useState<CarePlan | null>(null);
  const [items, setItems] = useState<CareItem[]>([]);
  const [schedules, setSchedules] = useState<CareSchedule[]>([]);
  const [modules, setModules] = useState<TherapyOption[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [dischargeDate, setDischargeDate] = useState(todayInSaoPaulo());
  const [templateId, setTemplateId] = useState("none");
  const [busy, setBusy] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<CareItemDraft>(blankCareItem(todayInSaoPaulo()));

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    const [{ data: planRow, error: planError }, { data: moduleRows, error: moduleError }, { data: templateRows, error: templateError }] = await Promise.all([
      supabase.from("care_plans").select("*").eq("patient_id", patientId).eq("hospital_id", hospitalId).eq("status", "ativo").maybeSingle(),
      supabase.from("hospital_modules").select("module:therapy_modules(id, name)").eq("hospital_id", hospitalId),
      supabase.from("care_plan_templates").select("id, name, discharge_type").eq("hospital_id", hospitalId).eq("is_active", true).order("name"),
    ]);
    if (planError || moduleError || templateError) { setLoadError(true); setLoading(false); return; }
    setPlan(planRow);
    setModules((moduleRows ?? []).flatMap((row) => {
      const module = Array.isArray(row.module) ? row.module[0] : row.module;
      return module ? [{ id: module.id, name: module.name }] : [];
    }));
    setTemplates(templateRows ?? []);
    if (planRow) {
      const { data: itemRows, error: itemError } = await supabase.from("care_items").select("*").eq("care_plan_id", planRow.id).order("status").order("start_date");
      if (itemError) { setLoadError(true); setLoading(false); return; }
      setItems(itemRows ?? []);
      const ids = (itemRows ?? []).map((item) => item.id);
      if (ids.length) {
        const { data: scheduleRows, error: scheduleError } = await supabase.from("care_item_schedules").select("*").in("care_item_id", ids).eq("is_active", true);
        if (scheduleError) { setLoadError(true); setLoading(false); return; }
        setSchedules(scheduleRows ?? []);
      } else setSchedules([]);
    } else {
      setItems([]);
      setSchedules([]);
    }
    setLoading(false);
  }, [patientId, hospitalId]);

  useEffect(() => { void load(); }, [load]);

  const applyTemplate = async (planId: string, planDischarge: string, chosenTemplate: string) => {
    const { data: templateItems, error } = await supabase.from("care_plan_template_items").select("*").eq("template_id", chosenTemplate).order("sort_order");
    if (error) throw error;
    if (!templateItems?.length) return 0;
    const rows = templateItems.map((item) => {
      const dates = getTemplateItemDates({ dischargeDate: planDischarge, startOffsetDays: item.default_start_offset_days, durationDays: item.default_duration_days, continuousUse: item.continuous_use });
      return {
        care_plan_id: planId, patient_id: patientId, hospital_id: hospitalId,
        item_type: item.item_type, title: item.title, dose: item.dose, route: item.route,
        location: item.location, material: item.material, instructions: item.instructions,
        warning_signs: item.warning_signs, module_id: item.module_id,
        start_date: dates.startDate, end_date: dates.endDate, continuous_use: item.continuous_use, status: "ativo" as const,
      };
    });
    const { error: insertError } = await supabase.from("care_items").insert(rows);
    if (insertError) throw insertError;
    return rows.length;
  };

  const createPlan = async () => {
    if (!dischargeDate) return toast.error("Informe a data da alta");
    setBusy(true);
    const { data, error } = await supabase.from("care_plans").insert({ patient_id: patientId, hospital_id: hospitalId, discharge_date: dischargeDate, status: "ativo" }).select("*").single();
    if (error || !data) {
      setBusy(false);
      return toast.error("Não foi possível criar o plano", { description: error?.message });
    }
    try {
      if (templateId !== "none") await applyTemplate(data.id, data.discharge_date, templateId);
      toast.success("Plano de cuidados criado");
    } catch (e) {
      toast.error("Plano criado, mas o modelo não foi aplicado", { description: (e as Error).message });
    }
    setBusy(false);
    await load();
  };

  const applyToExisting = async () => {
    if (!plan || templateId === "none") return;
    setBusy(true);
    try {
      const count = await applyTemplate(plan.id, plan.discharge_date, templateId);
      toast.success(count ? `${count} cuidados adicionados pelo modelo` : "O modelo não tem itens");
      setTemplateId("none");
    } catch (e) {
      toast.error("Não foi possível aplicar o modelo", { description: (e as Error).message });
    }
    setBusy(false);
    await load();
  };

  const closeItem = async (item: CareItem) => {
    if (!confirm(`Encerrar "${item.title}"? Ele deixará de aparecer como cuidado ativo.`)) return;
    const { error } = await supabase.from("care_items").update({ status: "encerrado" }).eq("id", item.id);
    if (error) return toast.error("Não foi possível encerrar", { description: error.message });
    toast.success("Cuidado encerrado");
    await load();
  };

  const closePlan = async () => {
    if (!plan || !confirm("Encerrar o plano de cuidados deste paciente?")) return;
    const { error } = await supabase.from("care_plans").update({ status: "encerrado" }).eq("id", plan.id);
    if (error) return toast.error("Não foi possível encerrar o plano", { description: error.message });
    toast.success("Plano encerrado");
    await load();
  };

  const openNew = () => { setDraft(blankCareItem(plan?.discharge_date ?? todayInSaoPaulo())); setDialogOpen(true); };
  const openEdit = (item: CareItem, duplicate = false) => {
    setDraft(draftFromItem(item, schedules.filter((s) => s.care_item_id === item.id), duplicate));
    setDialogOpen(true);
  };

  const templateSelect = (
    <div className="space-y-2">
      <Label>Modelo de plano</Label>
      <Select value={templateId} onValueChange={setTemplateId}>
        <SelectTrigger className="w-full sm:w-72"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Sem modelo</SelectItem>
          {templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name} — {t.discharge_type}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  if (loadError) return <div role="alert" className="space-y-3 py-6"><p>Não foi possível carregar o plano de cuidados.</p><Button variant="outline" onClick={load}>Tentar novamente</Button></div>;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl border border-accent/40 bg-accent/10 p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
        <p className="text-sm font-medium text-foreground">O app registra o que foi prescrito pela equipe e não sugere doses.</p>
      </div>

      {!plan ? (
        <Card className="space-y-4 p-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Criar plano de cuidados</h2>
            <p className="text-sm text-muted-foreground">Informe a data da alta e, se quiser, um modelo para agilizar.</p>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2"><Label htmlFor="discharge">Data da alta</Label><Input id="discharge" type="date" className="w-48" value={dischargeDate} onChange={(e) => setDischargeDate(e.target.value)} /></div>
            {templateSelect}
            <Button onClick={createPlan} disabled={busy}>{busy ? "Criando..." : "Criar plano"}</Button>
          </div>
        </Card>
      ) : (
        <>
          <Card className="flex flex-wrap items-end justify-between gap-4 p-5">
            <div>
              <p className="text-sm text-muted-foreground">Alta em</p>
              <p className="text-lg font-semibold text-foreground">{formatDateBR(plan.discharge_date)}</p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              {templateSelect}
              <Button variant="outline" onClick={applyToExisting} disabled={busy || templateId === "none"}>Aplicar modelo de plano</Button>
              <Button className="gap-2" onClick={openNew}><Plus className="h-4 w-4" /> Adicionar cuidado</Button>
            </div>
          </Card>

          {items.length === 0 ? (
            <Card className="border-dashed p-10 text-center">
              <ClipboardList className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-medium text-foreground">Nenhum cuidado no plano</p>
              <p className="text-sm text-muted-foreground">Adicione um cuidado ou aplique um modelo.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const itemSchedules = schedules.filter((s) => s.care_item_id === item.id);
                const closed = item.status === "encerrado";
                return (
                  <Card key={item.id} className={`p-5 ${closed ? "opacity-60" : ""}`}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-foreground">{item.title}</h3>
                          <Badge variant="secondary">{ITEM_TYPE_LABELS[item.item_type]}</Badge>
                          {closed && <Badge variant="outline">Encerrado</Badge>}
                        </div>
                        {item.dose && <p className="text-sm text-foreground">{item.dose}{item.route ? ` — ${item.route}` : ""}</p>}
                        {item.location && <p className="text-sm text-muted-foreground">Local: {item.location}</p>}
                        <p className="text-sm text-muted-foreground">{formatDateBR(item.start_date)} até {item.continuous_use ? "uso contínuo" : formatDateBR(item.end_date)}</p>
                        {itemSchedules.length > 0 && (
                          <p className="text-sm text-muted-foreground">
                            {itemSchedules.map((s) => `${s.fixed_time ? s.fixed_time.slice(0, 5) : `a cada ${s.interval_hours}h`} (${formatScheduleWeekdays(s.weekdays)})`).join(" · ")}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {!closed && <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openEdit(item)}><Pencil className="h-3.5 w-3.5" /> Editar</Button>}
                        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openEdit(item, true)}><Copy className="h-3.5 w-3.5" /> Duplicar</Button>
                        {!closed && <Button size="sm" variant="ghost" className="gap-1.5 text-destructive" onClick={() => closeItem(item)}><Square className="h-3.5 w-3.5" /> Encerrar</Button>}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
          <div className="flex justify-end">
            <Button variant="ghost" className="text-destructive" onClick={closePlan}>Encerrar plano</Button>
          </div>
          <CareItemFormDialog open={dialogOpen} onOpenChange={setDialogOpen} draft={draft} onDraftChange={setDraft} carePlanId={plan.id} patientId={patientId} hospitalId={hospitalId} modules={modules} onSaved={load} />
        </>
      )}
    </div>
  );
};

export default CarePlanPanel;
