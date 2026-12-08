/** Botão "Preciso de ajuda": sempre visível, leva ao chat com a equipe e mostra o telefone do hospital. */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LifeBuoy, Phone, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useHospitalContact } from "@/hooks/usePatientToday";

const HelpButton = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data: contact } = useHospitalContact();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-50 flex items-center gap-2 rounded-full bg-destructive px-4 py-3 text-sm font-semibold text-destructive-foreground shadow-lg active:scale-95"
      >
        <LifeBuoy className="h-5 w-5" /> Preciso de ajuda
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Precisa de ajuda?</DialogTitle>
            <DialogDescription>
              Em caso de febre alta, falta de ar, sangramento ou desmaio, procure atendimento de urgência ou ligue 192 (SAMU).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Button size="lg" className="w-full h-14 text-base" onClick={() => { setOpen(false); navigate("/chat?modo=atendente"); }}>
              <MessagesSquare className="mr-2 h-5 w-5" /> Falar com a equipe
            </Button>
            {contact?.contact_phone ? (
              <Button asChild size="lg" variant="outline" className="w-full h-14 text-base">
                <a href={`tel:${contact.contact_phone.replace(/[^\d+]/g, "")}`}>
                  <Phone className="mr-2 h-5 w-5" /> Ligar para {contact.name}: {contact.contact_phone}
                </a>
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground text-center">O telefone do hospital ainda não foi cadastrado pela equipe.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
export default HelpButton;
