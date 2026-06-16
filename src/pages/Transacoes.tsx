import { useNavigate } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { LatestTransactions } from "@/components/LatestTransactions";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const Transacoes = () => {
  const navigate = useNavigate();

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => navigate("/")} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Voltar ao Painel
          </Button>
          <h1 className="text-2xl font-bold">Histórico de Movimentações</h1>
          <div className="w-[140px]" />
        </div>
        <LatestTransactions />
      </div>
    </MainLayout>
  );
};

export default Transacoes;