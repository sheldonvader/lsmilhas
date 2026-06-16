import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Seller } from "@/components/SellerManager";

export function useSellers() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSellers = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("sellers")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      setSellers(data || []);
    } catch (error) {
      console.error("Erro ao carregar vendedores:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSellers();
  }, [fetchSellers]);

  const getSellerName = useCallback((sellerId: string | null) => {
    if (!sellerId) return null;
    const seller = sellers.find(s => s.id === sellerId);
    return seller?.name || null;
  }, [sellers]);

  return { sellers, isLoading, fetchSellers, getSellerName };
}
