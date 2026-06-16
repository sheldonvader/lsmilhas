import { useNavigate } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { ContasOperacionais } from "@/components/ContasOperacionais";
import { SellerManager } from "@/components/SellerManager";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { User } from "@/types";

const Contas = () => {
  const navigate = useNavigate();

  const handleSelectUser = (user: User) => {
    navigate(`/user-milhas/${user.id}`);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => navigate("/")} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Voltar ao Painel
          </Button>
          <h1 className="text-2xl font-bold">Todas as Contas</h1>
          <div className="w-[140px]" />
        </div>
        <ContasOperacionais onSelectUser={handleSelectUser} />
        <SellerManager />
      </div>
    </MainLayout>
  );
};

export default Contas;