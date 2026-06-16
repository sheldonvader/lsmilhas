import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, Users } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";

export interface Seller {
  id: string;
  name: string;
  created_at: string;
}

interface SellerManagerProps {
  onSellersChange?: () => void;
}

export function SellerManager({ onSellersChange }: SellerManagerProps) {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [newSellerName, setNewSellerName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [sellerToDelete, setSellerToDelete] = useState<Seller | null>(null);

  const fetchSellers = async () => {
    try {
      const { data, error } = await supabase
        .from("sellers")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      setSellers(data || []);
    } catch (error) {
      console.error("Erro ao carregar vendedores:", error);
    }
  };

  useEffect(() => {
    fetchSellers();
  }, []);

  const handleAddSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSellerName.trim()) {
      toast({
        title: "Erro",
        description: "Digite o nome do vendedor",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from("sellers")
        .insert({ name: newSellerName.trim() });

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Vendedor adicionado com sucesso",
      });

      setNewSellerName("");
      fetchSellers();
      onSellersChange?.();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao adicionar vendedor",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSeller = async () => {
    if (!sellerToDelete) return;

    try {
      const { error } = await supabase
        .from("sellers")
        .delete()
        .eq("id", sellerToDelete.id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Vendedor excluído com sucesso",
      });

      fetchSellers();
      onSellersChange?.();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao excluir vendedor. Pode haver transações vinculadas.",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsDeleteOpen(false);
      setSellerToDelete(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Gerenciar Vendedores
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleAddSeller} className="flex gap-2">
          <div className="flex-1">
            <Label htmlFor="seller-name" className="sr-only">
              Nome do vendedor
            </Label>
            <Input
              id="seller-name"
              value={newSellerName}
              onChange={(e) => setNewSellerName(e.target.value)}
              placeholder="Nome do vendedor"
              disabled={isLoading}
            />
          </div>
          <Button type="submit" disabled={isLoading}>
            <Plus className="h-4 w-4 mr-1" />
            Adicionar
          </Button>
        </form>

        {sellers.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead className="w-20">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sellers.map((seller) => (
                <TableRow key={seller.id}>
                  <TableCell>{seller.name}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSellerToDelete(seller);
                        setIsDeleteOpen(true);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {sellers.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Nenhum vendedor cadastrado
          </p>
        )}

        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Deseja excluir o vendedor "{sellerToDelete?.name}"? 
                Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteSeller}>
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
