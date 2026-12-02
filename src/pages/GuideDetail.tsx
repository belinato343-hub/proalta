/**
 * GuideDetail — Tela de orientações passo a passo.
 * Carrega da base o conteúdo migrado e exibe um passo por vez com progresso.
 */

import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronRight, ChevronLeft, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface GuideStep {
  id: string;
  step_order: number;
  title: string;
  instruction: string;
}

interface Guide {
  id: string;
  title: string;
  steps: GuideStep[];
}

const GuideDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [guide, setGuide] = useState<Guide | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchGuide = async () => {
      if (!id) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from("guides")
        .select("id, title, steps:guide_steps(id, step_order, title, instruction)")
        .eq("slug", id)
        .eq("content_type", "guide")
        .eq("is_active", true)
        .is("hospital_id", null)
        .maybeSingle();

      if (!active) return;
      if (error) {
        console.error("Erro ao carregar orientação:", error);
        setGuide(null);
      } else {
        setGuide(data ? {
          ...data,
          steps: [...(data.steps ?? [])].sort((a, b) => a.step_order - b.step_order),
        } : null);
      }
      setCurrentStep(0);
      setLoading(false);
    };

    fetchGuide();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-lg justify-center px-4 pt-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!guide || guide.steps.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-6">
        <button
          onClick={() => navigate("/orientacoes")}
          className="mb-4 flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </button>
        <p className="text-muted-foreground">Orientação não encontrada.</p>
      </div>
    );
  }

  const step = guide.steps[currentStep];
  const isLast = currentStep === guide.steps.length - 1;
  const isFirst = currentStep === 0;

  return (
    <div className="mx-auto max-w-lg px-4 pt-6">
      <button
        onClick={() => navigate("/orientacoes")}
        className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <h1 className="mb-2 text-xl font-bold text-foreground">{guide.title}</h1>

      <div className="mb-6 flex gap-1.5" aria-label={`Passo ${currentStep + 1} de ${guide.steps.length}`}>
        {guide.steps.map((item, i) => (
          <div
            key={item.id}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              i <= currentStep ? "bg-primary" : "bg-muted"
            }`}
          />
        ))}
      </div>

      <div className="animate-fade-in rounded-xl bg-card border border-border p-6 shadow-sm" key={step.id}>
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {currentStep + 1}
          </div>
          <h2 className="text-lg font-semibold text-foreground">{step.title}</h2>
        </div>
        <p className="text-base leading-relaxed text-muted-foreground">{step.instruction}</p>
      </div>

      <div className="mt-6 flex gap-3">
        {!isFirst && (
          <button
            onClick={() => setCurrentStep((s) => s - 1)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card py-4 text-sm font-medium text-foreground transition-colors hover:bg-muted active:scale-[0.98]"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>
        )}
        <button
          onClick={() => {
            if (isLast) {
              navigate("/orientacoes");
            } else {
              setCurrentStep((s) => s + 1);
            }
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 active:scale-[0.98]"
        >
          {isLast ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Concluir
            </>
          ) : (
            <>
              Próximo
              <ChevronRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default GuideDetail;
