import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { MainLayout } from "@/components/layout/MainLayout";
import { UserList } from "@/components/UserList";

import { GeneralPanel } from "@/components/GeneralPanel";
import { ClubesMilhas } from "@/components/ClubesMilhas";
import { DashboardFinanceiro } from "@/components/DashboardFinanceiro";
import { CpmCia } from "@/components/CpmCia";
import { RentedAccounts } from "@/components/RentedAccounts";
import { ControleLatam } from "@/components/ControleLatam";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { User } from "@/types";
import { User as SupabaseUser, Session } from '@supabase/supabase-js';
import logo from "@/assets/logo.jpg";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Redirect to auth if not logged in
        if (!session?.user) {
          navigate("/auth");
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (!session?.user) {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "Erro ao sair",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Logout realizado",
        description: "Até logo!",
      });
      navigate("/auth");
    }
  };

  if (!user) {
    return null;
  }

  const handleSelectUser = (user: User) => {
    // Navigate to UserMilhas page instead of showing UserTransactions inline
    navigate(`/user-milhas/${user.id}`);
  };

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Logo and Title */}
        <div className="flex flex-col items-center justify-center py-8">
          <div className="flex items-center justify-between w-full max-w-6xl mx-auto mb-4">
            <div className="flex-1"></div>
            <img 
              src={logo} 
              alt="LS Logo" 
              className="w-32 h-32"
            />
            <div className="flex-1 flex justify-end">
              <Button onClick={handleLogout} variant="outline">
                Sair
              </Button>
            </div>
          </div>
          <h2 className="text-4xl font-bold text-center">LS Milhas</h2>
        </div>

        {/* Main Content Tabs */}
        {/* Quick Access */}
        <div className="flex justify-center gap-3">
          <Button variant="outline" onClick={() => navigate("/cotacao")} className="gap-2">
            <span>📋</span> Cotação de Passagens
          </Button>
        </div>

        <Tabs defaultValue="painel-geral" className="w-full">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="painel-geral">Painel Geral</TabsTrigger>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="usuarios">Gerenciar Usuários</TabsTrigger>
            <TabsTrigger value="clubes-milhas">Clubes de Milhas</TabsTrigger>
            <TabsTrigger value="cpm-cia">CPM da Cia</TabsTrigger>
            <TabsTrigger value="contas-alugadas">Contas Alugadas</TabsTrigger>
            <TabsTrigger value="controle-latam">Controle LATAM</TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
            <DashboardFinanceiro />
          </TabsContent>
          <TabsContent value="usuarios">
            <UserList onSelectUser={handleSelectUser} />
          </TabsContent>
          <TabsContent value="painel-geral" className="space-y-6">
            <GeneralPanel onSelectUser={handleSelectUser} />
          </TabsContent>
          <TabsContent value="clubes-milhas">
            <ClubesMilhas />
          </TabsContent>
          <TabsContent value="cpm-cia">
            <CpmCia />
          </TabsContent>
          <TabsContent value="contas-alugadas">
            <RentedAccounts />
          </TabsContent>
          <TabsContent value="controle-latam">
            <ControleLatam />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Index;