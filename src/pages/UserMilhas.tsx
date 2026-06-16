import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { UserTransactions } from "@/components/UserTransactions";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@/types";

const UserMilhas = () => {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (!userId) return;

      try {
        const { data, error } = await supabase
          .from("users")
          .select("*")
          .eq("id", userId)
          .single();

        if (error) throw error;
        setUser(data);
      } catch (error) {
        console.error("Erro ao carregar usuário:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, [userId]);

  if (isLoading) {
    return (
      <MainLayout>
        <div>Carregando...</div>
      </MainLayout>
    );
  }

  if (!user) {
    return (
      <MainLayout>
        <div>Usuário não encontrado</div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <UserTransactions 
        user={user} 
        onClose={() => navigate("/")} 
      />
    </MainLayout>
  );
};

export default UserMilhas;