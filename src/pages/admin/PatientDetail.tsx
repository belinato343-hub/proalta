/** Prontuário administrativo do paciente e seu plano de cuidados pós-alta. */

import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, MessageCircle, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CarePlanPanel from "@/components/admin/CarePlanPanel";

interface PatientProfile {
  user_id: string;
  nome: string | null;
  tipo_sonda: string | null;
  hospital_origem: string | null;
  created_at: string;
}

const PatientDetail = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { hospitalId, loading: roleLoading } = useUserRole();
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [therapies, setTherapies] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPatient = useCallback(async () => {
    if (!hospitalId || !patientId) { setLoading(false); return; }
    setLoading(true);
    const [{ data: profile }, { data: therapyRows }] = await Promise.all([
      supabase
        .from("profiles")
        .select("user_id, nome, tipo_sonda, hospital_origem, created_at")
        .eq("user_id", patientId)
        .eq("hospital_id", hospitalId)
        .maybeSingle(),
      supabase
        .from("patient_therapies")
        .select("module:therapy_modules(name)")
        .eq("patient_id", patientId)
        .eq("hospital_id", hospitalId),
    ]);
    setPatient(profile);
    setTherapies((therapyRows ?? []).flatMap((row) => {
      const module = Array.isArray(row.module) ? row.module[0] : row.module;
      return module?.name ? [module.name] : [];
    }));
    setLoading(false);
  }, [hospitalId, patientId]);

  useEffect(() => {
    if (!roleLoading) void loadPatient();
  }, [roleLoading, loadPatient]);

  if (roleLoading || loading) {
    return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  if (!patient || !hospitalId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-medium text-foreground">Paciente não encontrado neste hospital.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/admin/pacientes")}>Voltar para pacientes</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" className="gap-2 px-0" onClick={() => navigate("/admin/pacientes")}>
          <ArrowLeft className="h-4 w-4" /> Voltar para pacientes
        </Button>
        <Button variant="outline" className="gap-2" onClick={() => navigate(`/admin/chat?patient=${patient.user_id}`)}>
          <MessageCircle className="h-4 w-4" /> Abrir chat
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <User className="h-7 w-7 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">{patient.nome || "Paciente sem nome"}</h1>
          <p className="text-sm text-muted-foreground">{patient.hospital_origem || "Acompanhamento pós-alta"}</p>
        </div>
      </div>

      <Tabs defaultValue="plan" className="space-y-5">
        <TabsList>
          <TabsTrigger value="summary">Resumo</TabsTrigger>
          <TabsTrigger value="plan">Plano de cuidados</TabsTrigger>
        </TabsList>
        <TabsContent value="summary">
          <Card className="max-w-2xl p-6">
            <h2 className="mb-4 text-lg font-semibold text-foreground">Dados do acompanhamento</h2>
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Terapias vinculadas</dt>
                <dd className="mt-1 font-medium text-foreground">{therapies.length ? therapies.join(", ") : "Nenhuma terapia específica"}</dd>
              </div>
              {patient.tipo_sonda && (
                <div>
                  <dt className="text-muted-foreground">Sonda</dt>
                  <dd className="mt-1 font-medium text-foreground">{patient.tipo_sonda}</dd>
                </div>
              )}
              <div className="flex items-center gap-2 text-muted-foreground">
                <CalendarDays className="h-4 w-4" />
                Paciente cadastrado no ProAlta
              </div>
            </dl>
          </Card>
        </TabsContent>
        <TabsContent value="plan">
          <CarePlanPanel patientId={patient.user_id} hospitalId={hospitalId} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PatientDetail;
