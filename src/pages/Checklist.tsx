/**
 * Checklist — Checklist diário de cuidados pós-alta.
 * O conteúdo vem de guides/guide_steps e é filtrado pelas terapias do paciente.
 * As marcações continuam locais nesta fase; a persistência será feita na Fase 3.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";

import { usePatientTherapies } from "@/hooks/usePatientTherapies";
import { supabase } from "@/integrations/supabase/client";

interface ChecklistItem {
  id: string;
  text: string;
  modules: string[];
}

const Checklist = () => {
  const navigate = useNavigate();
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const { filter } = usePatientTherapies();

  useEffect(() => {
    let active = true;

    const fetchChecklist = async () => {
      const { data, error } = await supabase
        .from("guides")
        .select("id, module:therapy_modules(slug), steps:guide_steps(id, step_order, instruction)")
        .eq("content_type", "checklist")
        .eq("is_active", true)
        .is("hospital_id", null);

      if (!active) return;
      if (error) {
        console.error("Erro ao carregar checklist:", error);
        setLoadError(true);
        setItems([]);
      } else {
        const nextItems = (data ?? []).flatMap((guide) => {
          const module = Array.isArray(guide.module) ? guide.module[0] : guide.module;
          const modules = module?.slug ? [module.slug] : [];
          return [...(guide.steps ?? [])]
            .sort((a, b) => a.step_order - b.step_order)
            .map((step) => ({ id: step.id, text: step.instruction, modules }));
        });
        setItems(nextItems);
        setLoadError(false);
      }
      setLoading(false);
    };

    fetchChecklist();
    return () => {
      active = false;
    };
  }, []);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleItems = filter(items);
  const visibleChecked = visibleItems.filter((item) => checked.has(item.id)).length;
  const progress = visibleItems.length === 0 ? 0 : Math.round((visibleChecked / visibleItems.length) * 100);

  return (
    <div className="mx-auto max-w-lg px-4 pt-6">
      <button
        onClick={() => navigate("/")}
        className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <h1 className="mb-1 text-xl font-bold text-foreground animate-fade-in">Checklist Diário</h1>
      <p className="mb-4 text-sm text-muted-foreground animate-fade-in">Marque cada cuidado realizado hoje</p>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : loadError ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <p className="text-sm font-medium text-foreground">Não foi possível carregar o checklist.</p>
          <p className="mt-1 text-sm text-muted-foreground">Verifique sua conexão e tente novamente.</p>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">Nenhum cuidado disponível no momento.</p>
        </div>
      ) : (
        <>
          <div className="mb-6 animate-fade-in">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">{visibleChecked} de {visibleItems.length}</span>
              <span className="text-sm font-semibold text-primary">{progress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {visibleItems.map((item, index) => {
              const isChecked = checked.has(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => toggle(item.id)}
                  className={`animate-slide-up flex items-center gap-4 rounded-xl border p-4 text-left transition-all active:scale-[0.98] ${
                    isChecked
                      ? "border-primary/30 bg-primary/5"
                      : "border-border bg-card hover:border-primary/20"
                  }`}
                  style={{ animationDelay: `${index * 0.04}s` }}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isChecked
                        ? "border-primary bg-primary"
                        : "border-muted-foreground/30"
                    }`}
                  >
                    {isChecked && <Check className="h-4 w-4 text-primary-foreground" />}
                  </div>
                  <span
                    className={`text-sm font-medium transition-colors ${
                      isChecked ? "text-muted-foreground line-through" : "text-foreground"
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
              );
            })}
          </div>

          {progress === 100 && (
            <div className="mt-6 animate-fade-in rounded-xl bg-primary/10 p-4 text-center">
              <p className="text-sm font-semibold text-primary">✅ Parabéns! Todos os cuidados foram realizados hoje.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Checklist;
