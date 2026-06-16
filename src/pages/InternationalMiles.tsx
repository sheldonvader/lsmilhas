import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User, type InternationalMiles, type InternationalMilesExit } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DraggableDialog, DraggableDialogContent, DraggableDialogTitle } from "@/components/ui/draggable-dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { InternationalMilesForm } from "@/components/InternationalMilesForm";
import { ArrowLeft, Plus, Edit, Trash2, ChevronLeft, ChevronRight, Undo2, Search, X, UserPen } from "lucide-react";
import { toast } from "sonner";
import { useUndoOperation } from "@/hooks/useUndoOperation";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { format } from "date-fns";
import { YearSelector } from "@/components/YearSelector";
import { UserForm } from "@/components/UserForm";
import { InternationalAirlineSummary } from "@/components/InternationalAirlineSummary";

export default function InternationalMilesPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { lastOperation, recordOperation, undoLastOperation } = useUndoOperation();
  const [user, setUser] = useState<User | null>(null);
  const [allTransactions, setAllTransactions] = useState<InternationalMiles[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formType, setFormType] = useState<'entry' | 'exit'>('entry');
  const [currentAirline, setCurrentAirline] = useState<'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar'>('tap');
  const [editingTransaction, setEditingTransaction] = useState<InternationalMiles | undefined>();
  const [deleteTransaction, setDeleteTransaction] = useState<InternationalMiles | null>(null);
  const [currentPage, setCurrentPage] = useState<Record<string, number>>({});
  const [itemsPerPage] = useState(10);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [filterDescription, setFilterDescription] = useState("");
  const [filterDate, setFilterDate] = useState<Date | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [isEditingUser, setIsEditingUser] = useState(false);

  // Get available years from transactions
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    allTransactions.forEach(t => {
      const year = new Date(t.transaction_date + 'T00:00:00').getFullYear();
      years.add(year);
    });
    years.add(new Date().getFullYear());
    return Array.from(years).sort((a, b) => b - a);
  }, [allTransactions]);

  // Calculate carry-over balance from previous years for a specific airline
  const getCarryOverBalance = (airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar') => {
    const previousYearTransactions = allTransactions.filter(t => {
      const year = new Date(t.transaction_date + 'T00:00:00').getFullYear();
      return t.airline === airline && year < selectedYear;
    });
    
    const entryTransactions = previousYearTransactions.filter(t => t.transaction_type === 'entry');
    const exitTransactions = previousYearTransactions.filter(t => t.transaction_type === 'exit');
    
    const totalEntryWithBonus = entryTransactions.reduce((sum, t) => {
      return sum + (t.quantity_acquired * (1 + (t.bonus_percentage || 0) / 100));
    }, 0);
    const totalExitQuantity = exitTransactions.reduce((sum, t) => sum + t.quantity_used, 0);
    
    return totalEntryWithBonus - totalExitQuantity;
  };

  // Estimated R$ value of the carry-over balance (uses prior-year average CPM)
  const getCarryOverValue = (airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar') => {
    const previousYearTransactions = allTransactions.filter(t => {
      const year = new Date(t.transaction_date + 'T00:00:00').getFullYear();
      return t.airline === airline && year < selectedYear;
    });
    const entryTransactions = previousYearTransactions.filter(t => t.transaction_type === 'entry');
    const totalEntryValue = entryTransactions.reduce((sum, t) => sum + (t.cost_reais || 0), 0);
    const totalEntryWithBonus = entryTransactions.reduce((sum, t) => {
      return sum + (t.quantity_acquired * (1 + (t.bonus_percentage || 0) / 100));
    }, 0);
    const balance = getCarryOverBalance(airline);
    if (totalEntryWithBonus <= 0 || balance <= 0) return 0;
    const avgCpm = totalEntryValue / totalEntryWithBonus; // R$/ponto
    return balance * avgCpm;
  };

  // Filter transactions by selected year
  const transactions = useMemo(() => {
    return allTransactions.filter(t => {
      const year = new Date(t.transaction_date + 'T00:00:00').getFullYear();
      return year === selectedYear;
    });
  }, [allTransactions, selectedYear]);

  // Fetch user data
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
      toast.error("Erro ao carregar dados do usuário");
    }
  };

  // Fetch transactions
  const fetchTransactions = async () => {
    if (!userId) return;
    
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("international_miles")
        .select("*")
        .eq("user_id", userId)
        .order("transaction_date", { ascending: false });

      if (error) throw error;
      setAllTransactions((data || []) as InternationalMiles[]);
    } catch (error) {
      console.error("Erro ao carregar transações:", error);
      toast.error("Erro ao carregar transações");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
    fetchTransactions();
  }, [userId]);

  // Calculate stock values for cards
  const calculateStock = (airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar') => {
    const airlineTransactions = transactions.filter(t => t.airline === airline);

    const carryOverQty = getCarryOverBalance(airline);
    const carryOverVal = getCarryOverValue(airline);

    if (airlineTransactions.length === 0) {
      const cpmCarry = carryOverQty > 0 ? (carryOverVal / carryOverQty) * 1000 : 0;
      return { quantity: carryOverQty, total_cost: carryOverVal, average_cpm: cpmCarry };
    }

    // Calculate total entries with bonus
    const entryTransactions = airlineTransactions.filter(t => t.transaction_type === 'entry');
    const totalEntryValue = entryTransactions.reduce((sum, t) => sum + t.cost_reais, 0);
    const totalEntryWithBonus = entryTransactions.reduce((sum, t) => {
      return sum + (t.quantity_acquired * (1 + (t.bonus_percentage || 0) / 100));
    }, 0);

    // Calculate total exits quantity
    const exitTransactions = airlineTransactions.filter(t => t.transaction_type === 'exit');
    const totalExitQuantity = exitTransactions.reduce((sum, t) => sum + t.quantity_used, 0);

    // Saldo de pontos = saldo anterior + entradas (com bônus) - saídas
    const balanceQuantity = (carryOverQty > 0 ? carryOverQty : 0) + totalEntryWithBonus - totalExitQuantity;

    // CPM médio ponderado: inclui saldo do ano anterior (qty/valor) + entradas do ano
    const totalQty = totalEntryWithBonus + (carryOverQty > 0 ? carryOverQty : 0);
    const totalVal = totalEntryValue + (carryOverQty > 0 ? carryOverVal : 0);
    const avgCpm = totalQty > 0 ? (totalVal / totalQty) * 1000 : 0;

    return {
      quantity: balanceQuantity,
      total_cost: totalVal,
      average_cpm: avgCpm,
    };
  };

  // Get all transactions by airline (both entry and exit)
  const getTransactionsByAirline = (airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar') => {
    let filtered = transactions.filter(t => t.airline === airline);
    
    // Apply description filter
    if (filterDescription) {
      filtered = filtered.filter(t => {
        const searchLower = filterDescription.toLowerCase();
        // Check different fields based on transaction type
        if (t.transaction_type === 'entry') {
          const entryTransaction = t as any;
          return entryTransaction.source?.toLowerCase().includes(searchLower) ||
                 entryTransaction.origin?.toLowerCase().includes(searchLower);
        } else {
          const exitTransaction = t as any;
          return exitTransaction.passenger?.toLowerCase().includes(searchLower);
        }
      });
    }
    
    // Apply date filter
    if (filterDate) {
      const filterDateStr = format(filterDate, "yyyy-MM-dd");
      filtered = filtered.filter(t => t.transaction_date === filterDateStr);
    }
    
    return filtered.sort((a, b) => {
        const dateA = new Date(a.transaction_date).getTime();
        const dateB = new Date(b.transaction_date).getTime();
        
        // Sort by date (oldest first)
        if (dateA !== dateB) {
          return dateA - dateB;
        }
        
        // If same date, entries first, then exits
        if (a.transaction_type === 'entry' && b.transaction_type === 'exit') {
          return -1;
        }
        if (a.transaction_type === 'exit' && b.transaction_type === 'entry') {
          return 1;
        }
        
        return 0;
      });
  };

  // Calculate totals for an airline
  const calculateTotals = (airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar') => {
    const airlineTransactions = transactions.filter(t => t.airline === airline);
    
    const entryTotals = airlineTransactions
      .filter(t => t.transaction_type === 'entry')
      .reduce((acc, t) => ({
        value: acc.value + t.cost_reais,
        quantity: acc.quantity + t.quantity_acquired
      }), { value: 0, quantity: 0 });

    const exitTotals = airlineTransactions
      .filter(t => t.transaction_type === 'exit')
      .reduce((acc, t) => ({
        value: acc.value + t.sale_value,
        quantity: acc.quantity + t.quantity_used
      }), { value: 0, quantity: 0 });

    return { entryTotals, exitTotals };
  };

  const handleAddTransaction = (
    airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar',
    type: 'entry' | 'exit' = 'entry'
  ) => {
    setCurrentAirline(airline);
    setFormType(type);
    setEditingTransaction(undefined);
    setIsFormOpen(true);
  };

  const handleEditTransaction = (transaction: InternationalMiles) => {
    setCurrentAirline(transaction.airline);
    setFormType(transaction.transaction_type);
    setEditingTransaction(transaction);
    setIsFormOpen(true);
  };

  const handleDuplicateTransaction = async (transaction: InternationalMiles) => {
    try {
      const { id, created_at, updated_at, ...rest } = transaction as any;
      const { error } = await supabase.from("international_miles").insert([rest]);
      if (error) throw error;
      toast.success("Transação duplicada com sucesso!");
      fetchTransactions();
    } catch (error) {
      console.error("Erro ao duplicar transação:", error);
      toast.error("Erro ao duplicar transação");
    }
  };

  const handleDeleteTransaction = async () => {
    if (!deleteTransaction) return;

    try {
      // Registrar dados antes de deletar
      recordOperation({ 
        type: 'delete', 
        table: 'international_miles', 
        data: deleteTransaction 
      });

      const { error } = await supabase
        .from("international_miles")
        .delete()
        .eq("id", deleteTransaction.id);

      if (error) throw error;
      
      toast.success("Transação excluída com sucesso!");
      fetchTransactions();
    } catch (error) {
      console.error("Erro ao excluir transação:", error);
      toast.error("Erro ao excluir transação");
    } finally {
      setDeleteTransaction(null);
    }
  };

  const handleUndo = async () => {
    const success = await undoLastOperation();
    if (success) {
      fetchTransactions();
    }
  };

  const getTotalPages = (totalItems: number) => Math.ceil(totalItems / itemsPerPage);

  const getPaginatedTransactions = (transactionsList: InternationalMiles[], airline: string, type: 'entry' | 'exit') => {
    const page = currentPage[`${airline}-${type}`] || 1;
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return transactionsList.slice(startIndex, endIndex);
  };

  const handlePageChange = (airline: string, type: 'entry' | 'exit', page: number) => {
    setCurrentPage(prev => ({
      ...prev,
      [`${airline}-${type}`]: page
    }));
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString + 'T00:00:00');
    return date.toLocaleDateString("pt-BR");
  };

  const formatTime = (createdAt: string | null | undefined) => {
    if (!createdAt) return "-";
    const date = new Date(createdAt);
    return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };

  const airlines = [
    { key: 'tap', name: 'TAP' },
    { key: 'iberia', name: 'Iberia' },
    { key: 'advantage', name: 'Advantage' },
    { key: 'copaairlines', name: 'Copa Airlines' },
    { key: 'flyingblue', name: 'Flying Blue' },
    { key: 'qatar', name: 'Qatar' }
  ] as const;

  if (!user) {
    return <div>Carregando...</div>;
  }

  // Check if user is Sheldon or Luma
  const allowedUsers = ['sheldon', 'luma'];
  const userIdentifier = user.nome_completo?.toLowerCase() || user.email?.toLowerCase() || '';
  const isAllowedUser = allowedUsers.some(name => userIdentifier.includes(name));

  if (!isAllowedUser) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="p-6">
              <h1 className="text-2xl font-bold text-center text-red-600 mb-4">
                Acesso Restrito
              </h1>
              <p className="text-center text-muted-foreground mb-4">
                Esta área é exclusiva para Sheldon e Luma.
              </p>
              <div className="flex justify-center">
                <Button onClick={() => navigate("/")} className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Voltar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Milhas Internacionais</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Nome: </span>
                <span className="font-medium">{user.nome_completo || '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">CPF: </span>
                <span className="font-medium">{user.cpf || '-'}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Telefone: </span>
                <span className="font-medium">{user.phone || '-'}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {lastOperation && (
              <Button onClick={handleUndo} variant="undo">
                <Undo2 className="mr-2 h-4 w-4" />
                Desfazer
              </Button>
            )}
            <Button 
              onClick={() => setIsEditingUser(true)}
              variant="outline"
            >
              <UserPen className="mr-2 h-4 w-4" />
              Editar Dados
            </Button>
            <Button onClick={() => navigate(`/user-pontos/${userId}`)} className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
              Pontos
            </Button>
            <Button onClick={() => navigate(`/user-milhas/${userId}`)} className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
              Milhas Nacionais
            </Button>
            <Button onClick={() => navigate("/")} className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
              Painel Geral
            </Button>
          </div>
        </div>

        {/* Year Selector */}
        <div className="flex items-center justify-between mb-4">
          <YearSelector 
            selectedYear={selectedYear}
            onYearChange={setSelectedYear}
            availableYears={availableYears}
          />
        </div>

        {/* Filters */}
        <Card className="mb-4">
          <CardContent className="pt-6">
            <div className="flex gap-4 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Filtrar por origem, fonte ou passageiro..."
                    value={filterDescription}
                    onChange={(e) => setFilterDescription(e.target.value)}
                    className="pl-9"
                  />
                  {filterDescription && (
                    <button
                      onClick={() => setFilterDescription("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2"
                    >
                      <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                    </button>
                  )}
                </div>
              </div>
              <div className="w-[240px]">
                <DatePicker
                  date={filterDate}
                  onSelect={(date) => setFilterDate(date || null)}
                  placeholder="Filtrar por data"
                />
              </div>
              {(filterDescription || filterDate) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilterDescription("");
                    setFilterDate(null);
                  }}
                >
                  Limpar Filtros
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Stock Summary - Carousel */}
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setCarouselIndex(Math.max(0, carouselIndex - 1))}
              disabled={carouselIndex === 0}
              className="absolute -left-4 top-1/2 -translate-y-1/2 z-10"
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full px-8">
              {airlines.slice(carouselIndex, carouselIndex + 4).map(({ key, name }) => {
                const stock = calculateStock(key);
                const carryOver = getCarryOverBalance(key);
                const totalBalance = stock.quantity + carryOver;
                
                // Calculate number of passengers from sales (exits)
                const salesTransactions = transactions.filter(t => t.airline === key && t.transaction_type === 'exit') as InternationalMilesExit[];
                const totalPassengers = salesTransactions.reduce((sum, t) => sum + (parseInt(t.passenger) || 0), 0);
                
                return (
                  <Card key={key}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">{name} - {selectedYear}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {carryOver !== 0 && (
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Saldo Inicial:</span>
                            <span className={`font-medium ${carryOver >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                              {carryOver >= 0 ? '+' : ''}{Math.round(carryOver).toLocaleString()}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Saldo Total:</span>
                          <span className={`font-medium ${totalBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {Math.round(totalBalance).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">CPM:</span>
                          <span className="font-medium">{formatCurrency(stock.average_cpm)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Pax:</span>
                          <span className="font-medium">{totalPassengers}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setCarouselIndex(Math.min(airlines.length - 4, carouselIndex + 1))}
              disabled={carouselIndex >= airlines.length - 4}
              className="absolute -right-4 top-1/2 -translate-y-1/2 z-10"
            >
              <ChevronRight className="h-6 w-6" />
            </Button>
          </div>
        </div>

        {/* Airlines Tabs */}
        <Tabs defaultValue="tap" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="tap">TAP</TabsTrigger>
            <TabsTrigger value="iberia">Iberia</TabsTrigger>
            <TabsTrigger value="advantage">Advantage</TabsTrigger>
            <TabsTrigger value="copaairlines">Copa Airlines</TabsTrigger>
            <TabsTrigger value="flyingblue">Flying Blue</TabsTrigger>
            <TabsTrigger value="qatar">Qatar</TabsTrigger>
          </TabsList>

          {airlines.map(({ key, name }) => {
            const { entryTotals, exitTotals } = calculateTotals(key);
            
            return (
              <TabsContent key={key} value={key}>
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle>Movimentações {name}</CardTitle>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleAddTransaction(key, 'entry')}
                          className="bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Adicionar Entrada
                        </Button>
                        <Button
                          onClick={() => handleAddTransaction(key, 'exit')}
                          className="bg-rose-600 text-white hover:bg-rose-700"
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Adicionar Saída
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
                <div className="mt-6">
                  <InternationalAirlineSummary
                    airlineKey={key}
                    airlineName={name}
                    transactions={transactions.filter((t) => t.airline === key)}
                    carryOverBalance={getCarryOverBalance(key)}
                    carryOverValue={getCarryOverValue(key)}
                    selectedYear={selectedYear}
                    onEdit={handleEditTransaction}
                    onDelete={(t) => setDeleteTransaction(t)}
                    onDuplicate={handleDuplicateTransaction}
                  />
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>

      {/* Form Dialog */}
      {isFormOpen && (
        <DraggableDialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DraggableDialogContent className="max-w-2xl">
            <DraggableDialogTitle>
              {editingTransaction 
                ? `Editar ${formType === 'entry' ? 'Entrada' : 'Saída'}`
                : `Adicionar ${formType === 'entry' ? 'Entrada' : 'Saída'}`
              }
            </DraggableDialogTitle>
            <InternationalMilesForm
              userId={userId!}
              airline={currentAirline}
              type={formType}
              editingTransaction={editingTransaction}
              onSuccess={() => {
                setIsFormOpen(false);
                fetchTransactions();
              }}
              onCancel={() => setIsFormOpen(false)}
              currentStock={calculateStock(currentAirline)}
            />
          </DraggableDialogContent>
        </DraggableDialog>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTransaction} onOpenChange={() => setDeleteTransaction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta transação? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTransaction}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit User Dialog */}
      <Dialog open={isEditingUser} onOpenChange={setIsEditingUser}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogTitle>Editar Dados do Usuário</DialogTitle>
          <UserForm
            editingUser={user}
            onUserAdded={async () => {
              setIsEditingUser(false);
              fetchUser();
            }}
            onCancel={() => setIsEditingUser(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}