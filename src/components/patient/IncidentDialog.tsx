/** Registro rápido de intercorrência (tipo, quando começou, observação) — gera alerta para a equipe. */
import { useState } from "react";
import { AlertOctagon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export const INCIDENT_TYPES = [
  { value: "febre", label: "Febre" },
  { value: "sangramento", label: "Sangramento" },
  { value: "dor", label: "Dor" },
  { value: "secrecao_curativo", label: "Secreção no curativo" },
  { value: "outro", label: "Outro problema" },
];

const nowLocalInput = () => {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const IncidentDialog = ({ hospitalId, carePlanId }: { hospitalId: string | null; carePlanId: string | null }) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("");
  const [startedAt, setStartedAt] = useState(nowLocalInput());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!user || !hospitalId || !type) return;
    setSaving(true);
    const { error } = await supabase.from("incident_reports").insert({
      patient_id: user.id, hospital_id: hospitalId, care_plan_id: carePlanId, incident_type: type,
      started_at: new Date(startedAt).toISOString(), note: note.trim() || null, severity: "nao_informada",
    });
    setSaving(false);
    if (error) { toast.error("Não foi possível registrar. Tente novamente ou use 'Preciso de ajuda'."); return; }
    toast.success("Registro enviado à equipe.");
    setOpen(false); setType(""); setNote(""); setStartedAt(nowLocalInput());
  };

  return (
    <>
      <Button variant="outline" size="lg" className="w-full h-14 text-base border-accent/40" onClick={() => setOpen(true)} disabled={!hospitalId}>
        <AlertOctagon className="mr-2 h-5 w-5 text-accent" /> Registrar um problema
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Registrar um problema</DialogTitle>
            <DialogDescription>A equipe será avisada. Em caso grave, procure atendimento de urgência.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>O que aconteceu?</Label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {INCIDENT_TYPES.map((t) => (
                  <Button key={t.value} type="button" variant={type === t.value ? "default" : "outline"} className="h-12" onClick={() => setType(t.value)}>
                    {t.label}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="inc-start">Quando começou?</Label>
              <Input id="inc-start" type="datetime-local" value={startedAt} max={nowLocalInput()} onChange={(e) => setStartedAt(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="inc-note">Observação (opcional)</Label>
              <Textarea id="inc-note" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button size="lg" className="w-full" onClick={save} disabled={!type || !startedAt || saving}>
              {saving ? "Enviando..." : "Enviar para a equipe"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
export default IncidentDialog;
