/** Modelos de plano de cuidados por tipo de alta, editáveis pelo hospital. */

import { useCallback, useEffect, useState } from "react";
import { Copy, LayoutTemplate, Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import { ITEM_TYPE_LABELS } from "@/lib/carePlan";

type Template = Tables<"care_plan_templates">;
type TemplateItem = Tables<"care_plan_template_items">;

interface ItemDraft {
  id?: string;
  item_type: TemplateItem["item_type"];
  title: string;
  dose: string;
  route: string;
  location: string;
  material: string;
  instructions: string;
  warning_signs: string;
  default_start_offset_days: string;
  default_duration_days: string;
  continuous_use: boolean;
}

const blankItem = (): ItemDraft => ({ item_type: "medicamento", title: "", dose: "", route: "", location: "", material: "", instructions: "", warning_signs: "", default_start_offset_days: "0", default_duration_days: "", continuous_use: false });

const CarePlanTemplates = () => {
  const { hospitalId, loading: roleLoading } = useUserRole();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [items, setItems] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [templateDialog, setTemplateDialog] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [tForm, setTForm] = useState({ name: "", discharge_type: "", description: "", is_active: true });
  const [itemDialog, setItemDialog] = useState<string | null>(null);
  const [iForm, setIForm] = useState<ItemDraft>(blankItem());

  const load = useCallback(async () => {
    if (!hospitalId) { setLoading(false); return; }
    const { data } = await supabase.from("care_plan_templates").select("*").eq("hospital_id", hospitalId).order("name");
    setTemplates(data ?? []);
    const ids = (data ?? []).map((t) => t.id);
    if (ids.length) {
      const { data: rows } = await supabase.from("care_plan_template_items").select("*").in("template_id", ids).order("sort_order");
      setItems(rows ?? []);
    } else setItems([]);
    setLoading(false);
  }, [hospitalId]);

  useEffect(() => { if (!roleLoading) void load(); }, [roleLoading, load]);

  const openTemplate = (t?: Template) => {
    setEditingTemplate(t ?? null);
    setTForm(t ? { name: t.name, discharge_type: t.discharge_type, description: t.description ?? "", is_active: t.is_active } : { name: "", discharge_type: "", description: "", is_active: true });
    setTemplateDialog(true);
  };

  const saveTemplate = async () => {
    if (!hospitalId || !tForm.name.trim() || !tForm.discharge_type.trim()) return toast.error("Informe o nome e o tipo de alta");
    const payload = { hospital_id: hospitalId, name: tForm.name.trim(), discharge_type: tForm.discharge_type.trim(), description: tForm.description.trim() || null, is_active: tForm.is_active };
    const { error } = editingTemplate
      ? await supabase.from("care_plan_templates").update(payload).eq("id", editingTemplate.id)
      : await supabase.from("care_plan_templates").insert(payload);
    if (error) return toast.error("Não foi possível salvar o modelo", { description: error.message });
    toast.success("Modelo salvo");
    setTemplateDialog(false);
    await load();
  };

  const removeTemplate = async (t: Template) => {
    if (!confirm(`Excluir o modelo "${t.name}"? Planos já criados não são alterados.`)) return;
    const { error } = await supabase.from("care_plan_templates").delete().eq("id", t.id);
    if (error) return toast.error("Não foi possível excluir", { description: error.message });
    toast.success("Modelo excluído");
    await load();
  };

  const openItem = (templateId: string, item?: TemplateItem, duplicate = false) => {
    setIForm(item ? {
      id: duplicate ? undefined : item.id, item_type: item.item_type, title: duplicate ? `${item.title} (cópia)` : item.title,
      dose: item.dose ?? "", route: item.route ?? "", location: item.location ?? "", material: item.material ?? "",
      instructions: item.instructions ?? "", warning_signs: item.warning_signs ?? "",
      default_start_offset_days: String(item.default_start_offset_days), default_duration_days: item.default_duration_days ? String(item.default_duration_days) : "",
      continuous_use: item.continuous_use,
    } : blankItem());
    setItemDialog(templateId);
  };

  const saveItem = async () => {
    if (!itemDialog || !iForm.title.trim()) return toast.error("Informe o título do cuidado");
    const offset = Number(iForm.default_start_offset_days);
    const duration = Number(iForm.default_duration_days);
    if (!Number.isInteger(offset) || offset < 0) return toast.error("O início deve ser um número de dias igual ou maior que zero");
    if (!iForm.continuous_use && (!Number.isInteger(duration) || duration < 1)) return toast.error("Informe a duração em dias ou marque uso contínuo");
    const payload = {
      template_id: itemDialog, item_type: iForm.item_type, title: iForm.title.trim(),
      dose: iForm.item_type === "medicamento" ? iForm.dose.trim() || null : null, route: iForm.item_type === "medicamento" ? iForm.route.trim() || null : null, location: ["curativo", "retorno_consulta", "exame"].includes(iForm.item_type) ? iForm.location.trim() || null : null,
      material: iForm.item_type === "curativo" ? iForm.material.trim() || null : null, instructions: iForm.instructions.trim() || null, warning_signs: iForm.warning_signs.trim() || null,
      default_start_offset_days: offset, default_duration_days: iForm.continuous_use ? null : duration, continuous_use: iForm.continuous_use,
      ...(iForm.id ? {} : { sort_order: items.filter((i) => i.template_id === itemDialog).length }),
    };
    const { error } = iForm.id
      ? await supabase.from("care_plan_template_items").update(payload).eq("id", iForm.id)
      : await supabase.from("care_plan_template_items").insert(payload);
    if (error) return toast.error("Não foi possível salvar o item", { description: error.message });
    toast.success("Item salvo");
    setItemDialog(null);
    await load();
  };

  const removeItem = async (item: TemplateItem) => {
    if (!confirm(`Remover "${item.title}" do modelo?`)) return;
    const { error } = await supabase.from("care_plan_template_items").delete().eq("id", item.id);
    if (error) return toast.error("Não foi possível remover", { description: error.message });
    await load();
  };

  if (roleLoading || loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  if (!hospitalId) return <p className="text-muted-foreground">Sua conta não está vinculada a um hospital.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2"><LayoutTemplate className="h-5 w-5 text-primary" /><h1 className="text-2xl font-bold text-foreground">Modelos de plano</h1></div>
          <p className="text-muted-foreground">Modelos por tipo de alta para agilizar o plantão. Os itens devem refletir protocolos da equipe.</p>
        </div>
        <Button className="gap-2" onClick={() => openTemplate()}><Plus className="h-4 w-4" /> Novo modelo</Button>
      </div>

      {templates.length === 0 ? (
        <Card className="border-dashed p-10 text-center"><p className="font-medium text-foreground">Nenhum modelo ainda</p><p className="text-sm text-muted-foreground">Crie o primeiro modelo do seu hospital.</p></Card>
      ) : templates.map((t) => {
        const tItems = items.filter((i) => i.template_id === t.id);
        return (
          <Card key={t.id} className="space-y-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2"><h2 className="text-lg font-semibold text-foreground">{t.name}</h2>{!t.is_active && <Badge variant="outline">Inativo</Badge>}</div>
                <p className="text-sm text-muted-foreground">Tipo de alta: {t.discharge_type}</p>
                {t.description && <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openItem(t.id)}><Plus className="h-3.5 w-3.5" /> Item</Button>
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => openTemplate(t)}><Pencil className="h-3.5 w-3.5" /> Editar</Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removeTemplate(t)} aria-label="Excluir modelo"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            {tItems.length === 0 ? <p className="text-sm text-muted-foreground">Sem itens.</p> : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {tItems.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{i.title} <span className="font-normal text-muted-foreground">· {ITEM_TYPE_LABELS[i.item_type]}</span></p>
                      <p className="text-xs text-muted-foreground">Começa {i.default_start_offset_days === 0 ? "no dia da alta" : `${i.default_start_offset_days} dia(s) após a alta`} · {i.continuous_use ? "uso contínuo" : `${i.default_duration_days} dia(s)`}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openItem(t.id, i)} aria-label="Editar item"><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => openItem(t.id, i, true)} aria-label="Duplicar item"><Copy className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="text-destructive" onClick={() => removeItem(i)} aria-label="Remover item"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}

      <Dialog open={templateDialog} onOpenChange={setTemplateDialog}>
        <DialogContent className="w-[calc(100%-2rem)]">
          <DialogHeader><DialogTitle>{editingTemplate ? "Editar modelo" : "Novo modelo"}</DialogTitle><DialogDescription>Defina o nome e o tipo de alta.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label htmlFor="t-name">Nome *</Label><Input id="t-name" value={tForm.name} onChange={(e) => setTForm({ ...tForm, name: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="t-type">Tipo de alta *</Label><Input id="t-type" value={tForm.discharge_type} onChange={(e) => setTForm({ ...tForm, discharge_type: e.target.value })} placeholder="Ex: pós-operatório" /></div>
            <div className="space-y-2"><Label>Descrição</Label><Textarea value={tForm.description} onChange={(e) => setTForm({ ...tForm, description: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={tForm.is_active} onCheckedChange={(c) => setTForm({ ...tForm, is_active: c === true })} /> Disponível para uso</label>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setTemplateDialog(false)}>Cancelar</Button><Button onClick={saveTemplate}>Salvar modelo</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!itemDialog} onOpenChange={(o) => !o && setItemDialog(null)}>
        <DialogContent className="max-h-[92vh] w-[calc(100%-2rem)] overflow-y-auto">
          <DialogHeader><DialogTitle>{iForm.id ? "Editar item do modelo" : "Novo item do modelo"}</DialogTitle><DialogDescription>As datas serão calculadas a partir da alta de cada paciente.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Tipo</Label>
              <Select value={iForm.item_type} onValueChange={(v) => setIForm({ ...iForm, item_type: v as TemplateItem["item_type"] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(ITEM_TYPE_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label htmlFor="i-title">Título *</Label><Input id="i-title" value={iForm.title} onChange={(e) => setIForm({ ...iForm, title: e.target.value })} /></div>
            {iForm.item_type === "medicamento" && <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label>Dose</Label><Input value={iForm.dose} onChange={(e) => setIForm({ ...iForm, dose: e.target.value })} /></div><div className="space-y-2"><Label>Via</Label><Input value={iForm.route} onChange={(e) => setIForm({ ...iForm, route: e.target.value })} /></div></div>}
            {iForm.item_type !== "medicamento" && iForm.item_type !== "outro" && <div className="space-y-2"><Label>Local</Label><Input value={iForm.location} onChange={(e) => setIForm({ ...iForm, location: e.target.value })} /></div>}
            {iForm.item_type === "curativo" && <div className="space-y-2"><Label>Materiais</Label><Input value={iForm.material} onChange={(e) => setIForm({ ...iForm, material: e.target.value })} /></div>}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Começa após a alta (dias)</Label><Input type="number" min="0" value={iForm.default_start_offset_days} onChange={(e) => setIForm({ ...iForm, default_start_offset_days: e.target.value })} /></div>
              {!iForm.continuous_use && <div className="space-y-2"><Label>Duração (dias)</Label><Input type="number" min="1" value={iForm.default_duration_days} onChange={(e) => setIForm({ ...iForm, default_duration_days: e.target.value })} /></div>}
            </div>
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={iForm.continuous_use} onCheckedChange={(c) => setIForm({ ...iForm, continuous_use: c === true })} /> Uso contínuo</label>
            <div className="space-y-2"><Label>Instruções</Label><Textarea value={iForm.instructions} onChange={(e) => setIForm({ ...iForm, instructions: e.target.value })} /></div>
            <div className="space-y-2"><Label>Sinais de alerta</Label><Textarea value={iForm.warning_signs} onChange={(e) => setIForm({ ...iForm, warning_signs: e.target.value })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setItemDialog(null)}>Cancelar</Button><Button onClick={saveItem}>Salvar item</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CarePlanTemplates;
