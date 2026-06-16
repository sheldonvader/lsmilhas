import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { toast } from "./ui/use-toast";
import { Pencil, Trash2, Plus, Search, UserCheck, UserX } from "lucide-react";
import { UserForm } from "./UserForm";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { Badge } from "./ui/badge";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";

interface UserListProps {
  onSelectUser: (user: User) => void;
}

export function UserList({ onSelectUser }: UserListProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [editingUser, setEditingUser] = useState<User | undefined>(undefined);
  const [deletingUser, setDeletingUser] = useState<User | undefined>(undefined);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .order("nome_completo");

      if (error) throw error;

      setUsers(data || []);
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao carregar usuários",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteUser = async () => {
    if (!deletingUser) return;

    try {
      const { error } = await supabase
        .from("users")
        .delete()
        .eq("id", deletingUser.id);

      if (error) throw error;

      toast({
        title: "Usuário excluído",
        description: "O usuário foi excluído com sucesso",
      });

      fetchUsers();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao excluir o usuário",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setDeletingUser(undefined);
    }
  };

  const toggleUserActive = async (user: User, e: React.MouseEvent) => {
    e.stopPropagation();
    const newStatus = !user.is_active;
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: newStatus } : u));
    const { error } = await supabase.from("users").update({ is_active: newStatus }).eq("id", user.id);
    if (error) {
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: !newStatus } : u));
      toast({ title: "Erro", description: "Erro ao alterar status", variant: "destructive" });
    } else {
      toast({ title: newStatus ? "Conta ativada" : "Conta desativada" });
    }
  };

  const [searchTerm, setSearchTerm] = useState("");

  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    return (
      user.email?.toLowerCase().includes(searchLower) ||
      user.nome_completo?.toLowerCase().includes(searchLower) ||
      user.cpf?.toLowerCase().includes(searchLower) ||
      user.phone?.toLowerCase().includes(searchLower)
    );
  });

  const activeUsers = filteredUsers.filter(u => u.is_active !== false);
  const inactiveUsers = filteredUsers.filter(u => u.is_active === false);

  const renderUserCard = (user: User, index: number) => (
    <Card key={user.id} className="cursor-pointer hover:border-primary transition-colors">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">
          <span className="text-muted-foreground mr-2">{index + 1}.</span>
          {user.nome_completo || user.email || "Usuário sem nome"}
        </CardTitle>
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="icon"
            title={user.is_active ? "Desativar conta" : "Ativar conta"}
            onClick={(e) => toggleUserActive(user, e)}
          >
            {user.is_active ? (
              <UserCheck className="h-4 w-4 text-green-600" />
            ) : (
              <UserX className="h-4 w-4 text-red-500" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              setEditingUser(user);
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              setDeletingUser(user);
            }}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent onClick={() => onSelectUser(user)}>
        <div className="space-y-3 text-sm text-muted-foreground">
          <div className="space-y-1">
            {user.phone && <div>Telefone: {user.phone}</div>}
            {user.cpf && <div>CPF: {user.cpf}</div>}
          </div>
          
          {/* Programas cadastrados */}
          <div className="mt-4 pt-2 border-t border-border/30">
            <div className="font-medium text-foreground mb-1">Programas:</div>
             {user.livelo_login && (
               <div className="text-xs">
                 <span className="font-medium">Livelo:</span> {user.livelo_login}
                 {user.livelo_senha && <span> | Senha: {user.livelo_senha}</span>}
               </div>
             )}
             {user.esfera_login && (
               <div className="text-xs">
                 <span className="font-medium">Esfera:</span> {user.esfera_login}
                 {user.esfera_senha && <span> | Senha: {user.esfera_senha}</span>}
               </div>
             )}
             {user.latam_login && (
               <div className="text-xs">
                 <span className="font-medium">LATAM:</span> {user.latam_login}
                 {user.latam_senha && <span> | Senha: {user.latam_senha}</span>}
               </div>
             )}
             {user.smiles_login && (
               <div className="text-xs">
                 <span className="font-medium">Smiles:</span> {user.smiles_login}
                 {user.smiles_senha && <span> | Senha: {user.smiles_senha}</span>}
               </div>
             )}
             {user.azul_login && (
               <div className="text-xs">
                 <span className="font-medium">Azul:</span> {user.azul_login}
                 {user.azul_senha && <span> | Senha: {user.azul_senha}</span>}
               </div>
             )}
            {!user.livelo_login && !user.esfera_login && !user.latam_login && !user.smiles_login && !user.azul_login && (
              <div className="text-xs text-muted-foreground">Nenhum programa cadastrado</div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold">Usuários ({filteredUsers.length})</h2>
        <div className="flex gap-2 w-full sm:w-auto sm:flex-1 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar por nome, email ou CPF..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button onClick={() => setIsAddingUser(true)}>
            <Plus className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Adicionar</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-10">Carregando usuários...</div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-10">
          <p className="mb-4">
            {searchTerm ? "Nenhum usuário encontrado com esse critério de busca" : "Nenhum usuário cadastrado"}
          </p>
          {!searchTerm && (
            <Button onClick={() => setIsAddingUser(true)}>
              Adicionar primeiro usuário
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Contas Ativas */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <UserCheck className="h-5 w-5 text-green-600" />
              <h3 className="text-xl font-semibold">Contas Ativas</h3>
              <Badge variant="secondary" className="bg-green-100 text-green-800">{activeUsers.length}</Badge>
            </div>
            {activeUsers.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">Nenhuma conta ativa encontrada.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeUsers.map((user, index) => renderUserCard(user, index))}
              </div>
            )}
          </div>

          {/* Contas Inativas */}
          {inactiveUsers.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <UserX className="h-5 w-5 text-red-500" />
                <h3 className="text-xl font-semibold">Contas Inativas</h3>
                <Badge variant="secondary" className="bg-red-100 text-red-800">{inactiveUsers.length}</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-70">
                {inactiveUsers.map((user, index) => renderUserCard(user, index))}
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog 
        open={isAddingUser || !!editingUser} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddingUser(false);
            setEditingUser(undefined);
          }
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogTitle className="sr-only">
            {editingUser ? "Editar Usuário" : "Adicionar Novo Usuário"}
          </DialogTitle>
          <UserForm 
            onUserAdded={() => {
              fetchUsers();
              setIsAddingUser(false);
              setEditingUser(undefined);
            }}
            editingUser={editingUser}
            onCancel={() => {
              setIsAddingUser(false);
              setEditingUser(undefined);
            }}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingUser}
        onOpenChange={(open) => {
          if (!open) setDeletingUser(undefined);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.
              Todas as transações associadas a este usuário também serão excluídas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
