import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, AlertTriangle, Ban, MinusCircle, CreditCard, Calendar, DollarSign } from "lucide-react";

interface ClubeInfoProps {
  userId: string;
  // Programa do app (ex.: 'latam', 'smiles', 'azul', 'livelo')
  program: string;
}

interface ClubeRow {
  programa_milhas: string;
  valor_clube: number;
  dia_vencimento: number;
  cartao_nome: string | null;
  cartao_final: string | null;
  status_pagamento_mes: string;
  data_pagamento: string | null;
  data_vencimento: string | null;
  data_proximo_pagamento: string | null;
}

// Mapeia a chave do programa do app para o nome usado em clubes_milhas
const PROGRAM_TO_CLUBE: Record<string, string> = {
  latam: "LATAM PASS",
  smiles: "SMILES",
  azul: "TUDO AZUL",
  livelo: "LIVELO",
};

function getStatusVisual(status: string, diaVencimento: number): { label: string; color: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode } {
  if (status === "DESATIVADO") return { label: "DESATIVADO", color: "outline", icon: <Ban className="h-3 w-3" /> };
  if (status === "SEM CLUBE") return { label: "SEM CLUBE", color: "secondary", icon: <MinusCircle className="h-3 w-3" /> };
  if (status === "PAGO") return { label: "PAGO", color: "default", icon: <CheckCircle className="h-3 w-3" /> };
  if (status === "VENCIDO") return { label: "VENCIDO", color: "destructive", icon: <AlertTriangle className="h-3 w-3" /> };
  const hoje = new Date().getDate();
  if (diaVencimento >= hoje) return { label: "A VENCER", color: "secondary", icon: <Clock className="h-3 w-3" /> };
  return { label: "VENCIDO", color: "destructive", icon: <AlertTriangle className="h-3 w-3" /> };
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value || 0);

const formatDate = (dateString: string | null | undefined) => {
  if (!dateString) return null;
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("pt-BR");
};

export function ClubeInfo({ userId, program }: ClubeInfoProps) {
  const [clube, setClube] = useState<ClubeRow | null>(null);
  const [loading, setLoading] = useState(true);

  const programaNome = PROGRAM_TO_CLUBE[program.toLowerCase()];

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!userId || !programaNome) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data } = await supabase
        .from("clubes_milhas")
        .select("programa_milhas, valor_clube, dia_vencimento, cartao_nome, cartao_final, status_pagamento_mes, data_pagamento, data_vencimento, data_proximo_pagamento")
        .eq("usuario_id", userId)
        .eq("programa_milhas", programaNome)
        .maybeSingle();
      if (active) {
        setClube((data as ClubeRow) || null);
        setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [userId, programaNome]);

  if (loading || !clube) return null;

  const sv = getStatusVisual(clube.status_pagamento_mes, clube.dia_vencimento);

  return (
    <Card>
      <CardContent className="py-3 px-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="font-semibold">Clube de Milhas</span>

          <Badge variant={sv.color} className="flex items-center gap-1">
            {sv.icon}
            {sv.label}
          </Badge>

          <div className="flex items-center gap-1.5">
            <DollarSign className="h-4 w-4 opacity-70" />
            <span>{formatCurrency(clube.valor_clube)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 opacity-70" />
            <span>Vence dia {clube.dia_vencimento}</span>
          </div>

          {clube.cartao_nome && (
            <div className="flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 opacity-70" />
              <span>
                {clube.cartao_nome}
                {clube.cartao_final && ` •••• ${clube.cartao_final}`}
              </span>
            </div>
          )}

          {clube.data_proximo_pagamento && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 opacity-70" />
              <span>Próx. pagamento: {formatDate(clube.data_proximo_pagamento)}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}