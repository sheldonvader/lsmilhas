import { useState, useEffect, useMemo, useCallback } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Edit, Plus, Trash2, Plane, ChevronLeft, ChevronRight, Undo2, Search, X, UserPen } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User, Transaction } from "@/types";
import { TransactionForm } from "@/components/TransactionForm";
import { toast } from "sonner";
import { useUndoOperation } from "@/hooks/useUndoOperation";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { format } from "date-fns";
import { YearSelector } from "@/components/YearSelector";
import { ProgramCredentials } from "@/components/ProgramCredentials";
import { ClubeInfo } from "@/components/ClubeInfo";
import { AccountVerificationToggle } from "@/components/AccountVerificationToggle";
import { UserForm } from "@/components/UserForm";
import { LiveloMovimentacoes } from "@/components/LiveloMovimentacoes";
import { calculateClosingBalance, loadCarryOverAdjustment, getEffectiveCarryOver } from "@/lib/carryOverUtils";
import { PointProgramsManager, KNOWN_POINT_PROGRAMS } from "@/components/PointProgramsManager";
import { Settings2 } from "lucide-react";

const UserPontos = () => {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const { lastOperation, recordOperation, undoLastOperation } = useUndoOperation();
  const [user, setUser] = useState<User | null>(null);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [isAddingTransaction, setIsAddingTransaction] = useState(false);
  const [addingTransactionType, setAddingTransactionType] = useState<'income' | 'expense'>('income');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>(undefined);
  const [deleteTransaction, setDeleteTransaction] = useState<Transaction | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedTransactions, setSelectedTransactions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectAllIncome, setSelectAllIncome] = useState(false);
  const [selectAllExpense, setSelectAllExpense] = useState(false);
  const [activeAccount, setActiveAccount] = useState<string>('livelo');
  const [userPrograms, setUserPrograms] = useState<string[]>([]);
  const [isManagingPrograms, setIsManagingPrograms] = useState(false);
  const [filterDescription, setFilterDescription] = useState("");
  const [filterStartDate, setFilterStartDate] = useState<Date | null>(null);
  const [filterEndDate, setFilterEndDate] = useState<Date | null>(null);
  const [filterTipo, setFilterTipo] = useState<string>("TODOS");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [isEditingUser, setIsEditingUser] = useState(false);
  const TRANSACTIONS_PER_PAGE = 10;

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

  // Manual carry-over adjustments state
  const [carryOverAdjustments, setCarryOverAdjustments] = useState<Record<string, { quantity: number; value: number } | null>>({});

  // Load carry-over adjustments from DB
  const loadAdjustments = useCallback(async () => {
    if (!userId) return;
    const adjustments: Record<string, { quantity: number; value: number } | null> = {};
    const accountsToLoad = userPrograms.length > 0 ? userPrograms : ['livelo', 'esfera', 'allaccor'];
    for (const acct of accountsToLoad) {
      adjustments[acct] = await loadCarryOverAdjustment(userId, acct, selectedYear);
    }
    setCarryOverAdjustments(adjustments);
  }, [userId, selectedYear, userPrograms]);

  useEffect(() => {
    loadAdjustments();
  }, [loadAdjustments]);

  // Load active point programs for this user (dynamic tabs)
  const loadUserPrograms = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from("user_point_programs")
      .select("program_name, is_active")
      .eq("user_id", userId)
      .eq("is_active", true);
    if (error) {
      console.error("Erro ao carregar programas do usuário", error);
      return;
    }
    const list = (data || []).map((r: any) => r.program_name);
    const fallback = list.length > 0 ? list : ['livelo', 'esfera'];
    setUserPrograms(fallback);
    setActiveAccount(prev => (fallback.includes(prev) ? prev : fallback[0]) as any);
  }, [userId]);

  useEffect(() => {
    loadUserPrograms();
  }, [loadUserPrograms]);

  // Calculate carry-over balance using chronological replay (correct closing CPM)
  const getCarryOverBalance = (account: string) => {
    const calculated = calculateClosingBalance(allTransactions, account, selectedYear, false);
    const manual = carryOverAdjustments[account] || null;
    const effective = getEffectiveCarryOver(calculated, manual);
    return { points: effective.points, value: effective.value, isManual: effective.isManual };
  };

  // Filter transactions by selected year
  const transactions = useMemo(() => {
    return allTransactions.filter(t => {
      const year = new Date(t.transaction_date + 'T00:00:00').getFullYear();
      return year === selectedYear;
    });
  }, [allTransactions, selectedYear]);

  const fetchUserAndTransactions = async () => {
    if (!userId) return;

    setIsLoading(true);
    try {
      // Fetch user data
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("id", userId)
        .single();

      if (userError) throw userError;

      // Fetch transactions for the user's active point programs
      const { data: programsData } = await supabase
        .from("user_point_programs")
        .select("program_name")
        .eq("user_id", userId)
        .eq("is_active", true);
      const activePrograms = (programsData || []).map((r: any) => r.program_name);
      const accountsToFetch = activePrograms.length > 0 ? activePrograms : ['livelo', 'esfera', 'allaccor'];
      const { data: transactionsData, error: transactionsError } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", userId)
        .in("account", accountsToFetch)
        .order("transaction_date", { ascending: false });

      if (transactionsError) throw transactionsError;

      setUser(userData);
      setAllTransactions((transactionsData || []) as Transaction[]);
      console.log("Transações carregadas:", transactionsData?.length || 0);
    } catch (error) {
      toast.error("Erro ao carregar dados");
      console.error("Erro ao carregar dados:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchUserAndTransactions();
    }
  }, [userId]);

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction);
  };

  const handleDuplicateTransaction = async (transaction: Transaction) => {
    try {
      const { id, created_at, ...rest } = transaction as any;
      const { error } = await supabase.from("transactions").insert([rest]);
      if (error) throw error;
      toast.success("Transação duplicada com sucesso!");
      fetchUserAndTransactions();
    } catch (error) {
      console.error("Erro ao duplicar transação:", error);
      toast.error("Erro ao duplicar transação");
    }
  };

  const handleDeleteTransactions = async () => {
    try {
      // Buscar dados antes de deletar para registro
      const transactionsToDelete = transactions.filter(t => selectedTransactions.includes(t.id));
      
      const { error } = await supabase
        .from("transactions")
        .delete()
        .in("id", selectedTransactions);

      if (error) throw error;

      // Registrar operação de deleção múltipla (apenas a última)
      if (transactionsToDelete.length > 0) {
        recordOperation({ 
          type: 'delete', 
          table: 'transactions', 
          data: transactionsToDelete[transactionsToDelete.length - 1] 
        });
      }

      toast.success(`${selectedTransactions.length} transações foram excluídas com sucesso`);

      fetchUserAndTransactions();
      setSelectedTransactions([]);
    } catch (error) {
      toast.error("Ocorreu um erro ao excluir as transações");
      console.error(error);
    } finally {
      setIsDeleteConfirmOpen(false);
    }
  };

  const handleDeleteSingleTransaction = async () => {
    if (!deleteTransaction) return;

    try {
      // Registrar dados antes de deletar
      recordOperation({ 
        type: 'delete', 
        table: 'transactions', 
        data: deleteTransaction 
      });

      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", deleteTransaction.id);

      if (error) throw error;
      
      toast.success("Transação excluída com sucesso!");
      fetchUserAndTransactions();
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
      fetchUserAndTransactions();
    }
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

  const formatQuantity = (quantity: number) => {
    return new Intl.NumberFormat("pt-BR").format(quantity);
  };

  // Get paginated transactions by account (most recent first)
  const getPaginatedTransactions = (account: string, page: number) => {
    let allTransactions = transactions
      .filter(t => t.account === account);
    
    // Apply description filter
    if (filterDescription) {
      allTransactions = allTransactions.filter(t => 
        t.source_destination?.toLowerCase().includes(filterDescription.toLowerCase()) ||
        t.observation?.toLowerCase().includes(filterDescription.toLowerCase())
      );
    }
    
    // Apply date range filter
    if (filterStartDate) {
      const startDateStr = format(filterStartDate, "yyyy-MM-dd");
      allTransactions = allTransactions.filter(t => t.transaction_date >= startDateStr);
    }
    if (filterEndDate) {
      const endDateStr = format(filterEndDate, "yyyy-MM-dd");
      allTransactions = allTransactions.filter(t => t.transaction_date <= endDateStr);
    }
    
    allTransactions = allTransactions.sort((a, b) => {
        const dateA = new Date(a.transaction_date).getTime();
        const dateB = new Date(b.transaction_date).getTime();
        
        // Sort by date (newest first)
        if (dateA !== dateB) {
          return dateB - dateA;
        }
        
        // For same date, expense first, then income
        if (a.transaction_type === 'expense' && b.transaction_type === 'income') {
          return -1;
        }
        if (a.transaction_type === 'income' && b.transaction_type === 'expense') {
          return 1;
        }
        
        return 0;
      });

    const startIndex = (page - 1) * TRANSACTIONS_PER_PAGE;
    const endIndex = startIndex + TRANSACTIONS_PER_PAGE;
    return allTransactions.slice(startIndex, endIndex);
  };

  // Get total pages for an account
  const getTotalPages = (account: string) => {
    const totalTransactions = transactions.filter(t => t.account === account).length;
    return Math.ceil(totalTransactions / TRANSACTIONS_PER_PAGE);
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleToggleSelectAll = (type: 'income' | 'expense', account: string) => {
    const allTransactions = getTransactionsByAccount(account);
    const transactionsByType = allTransactions.filter(t => t.transaction_type === type);
    const transactionIds = transactionsByType.map(t => t.id);
    
    if (type === 'income') {
      const allSelected = transactionIds.every(id => selectedTransactions.includes(id));
      if (allSelected) {
        setSelectedTransactions(prev => prev.filter(id => !transactionIds.includes(id)));
        setSelectAllIncome(false);
      } else {
        setSelectedTransactions(prev => [...new Set([...prev, ...transactionIds])]);
        setSelectAllIncome(true);
      }
    } else {
      const allSelected = transactionIds.every(id => selectedTransactions.includes(id));
      if (allSelected) {
        setSelectedTransactions(prev => prev.filter(id => !transactionIds.includes(id)));
        setSelectAllExpense(false);
      } else {
        setSelectedTransactions(prev => [...new Set([...prev, ...transactionIds])]);
        setSelectAllExpense(true);
      }
    }
  };

  const handleToggleTransaction = (transactionId: string) => {
    setSelectedTransactions(prev => {
      if (prev.includes(transactionId)) {
        return prev.filter(id => id !== transactionId);
      } else {
        return [...prev, transactionId];
      }
    });
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = (account: string) => {
    const totalPages = getTotalPages(account);
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Get all transactions by account (both income and expense) with filters applied
  const getTransactionsByAccount = (account: string) => {
    let filtered = transactions.filter(t => t.account === account);
    
    // Apply description filter
    if (filterDescription) {
      filtered = filtered.filter(t => 
        t.source_destination?.toLowerCase().includes(filterDescription.toLowerCase()) ||
        t.observation?.toLowerCase().includes(filterDescription.toLowerCase())
      );
    }
    
    // Apply date range filter
    if (filterStartDate) {
      const startDateStr = format(filterStartDate, "yyyy-MM-dd");
      filtered = filtered.filter(t => t.transaction_date >= startDateStr);
    }
    if (filterEndDate) {
      const endDateStr = format(filterEndDate, "yyyy-MM-dd");
      filtered = filtered.filter(t => t.transaction_date <= endDateStr);
    }
    
    return filtered.sort((a, b) => {
      const dateA = new Date(a.transaction_date).getTime();
      const dateB = new Date(b.transaction_date).getTime();
      
      // Sort by date (newest first)
      if (dateA !== dateB) {
        return dateB - dateA;
      }
      
      // If same date, income first, then expenses
      if (a.transaction_type === 'income' && b.transaction_type === 'expense') {
        return -1;
      }
      if (a.transaction_type === 'expense' && b.transaction_type === 'income') {
        return 1;
      }
      
      return 0;
    });
  };

  // Calculate totals for an account
  const calculateTotals = (account: string) => {
    const accountTransactions = transactions.filter(t => t.account === account);
    
    const incomeTotals = accountTransactions
      .filter(t => t.transaction_type === 'income')
      .reduce((acc, t) => ({
        value: acc.value + t.amount,
        quantity: acc.quantity + t.quantity
      }), { value: 0, quantity: 0 });

    const expenseTotals = accountTransactions
      .filter(t => t.transaction_type === 'expense')
      .reduce((acc, t) => ({
        value: acc.value + t.amount,
        quantity: acc.quantity + t.quantity
      }), { value: 0, quantity: 0 });

    return { incomeTotals, expenseTotals };
  };

  // Calculate stock using chronological replay (same logic as LiveloMovimentacoes)
  // CPM Atual is based on the current cycle (after last exit)
  const calculateStock = (account: string) => {
    const accountTransactions = transactions.filter(t => t.account === account);
    const carryOver = getCarryOverBalance(account);

    // Sort chronologically: by date, income before expense, then by created_at
    const sorted = [...accountTransactions].sort((a, b) => {
      if (a.transaction_date !== b.transaction_date) return a.transaction_date.localeCompare(b.transaction_date);
      if (a.transaction_type === 'income' && b.transaction_type === 'expense') return -1;
      if (a.transaction_type === 'expense' && b.transaction_type === 'income') return 1;
      return (a.created_at || '').localeCompare(b.created_at || '');
    });

    // Replay to get final balance and track last exit
    let saldoQtd = carryOver.points > 0 ? carryOver.points : 0;
    let saldoValor = carryOver.points > 0 ? carryOver.value : 0;
    let lastExitIndex = -1;
    let saldoAfterLastExit = { qty: 0, value: 0 };

    for (let i = 0; i < sorted.length; i++) {
      const tx = sorted[i];
      if (tx.transaction_type === 'income') {
        saldoQtd += tx.quantity;
        saldoValor += tx.amount;
      } else {
        const precoMedio = saldoQtd > 0 ? saldoValor / saldoQtd : 0;
        const valorSaida = tx.quantity * precoMedio;
        saldoQtd -= tx.quantity;
        saldoValor -= valorSaida;
        if (saldoQtd < 0) saldoQtd = 0;
        if (saldoValor < 0) saldoValor = 0;
        lastExitIndex = i;
        saldoAfterLastExit = { qty: saldoQtd, value: saldoValor };
      }
    }

    // CPM Atual: based on cycle after last exit
    let cpmAtualValorTotal: number;
    let cpmAtualPontosTotal: number;

    if (lastExitIndex === -1) {
      // No exits at all: CPM = weighted average of all entries (including carryover)
      cpmAtualValorTotal = saldoValor;
      cpmAtualPontosTotal = saldoQtd;
    } else {
      // Cycle starts with remaining balance after last exit + new entries after it
      let cycleValor = saldoAfterLastExit.value;
      let cycleQtd = saldoAfterLastExit.qty;
      for (let i = lastExitIndex + 1; i < sorted.length; i++) {
        const tx = sorted[i];
        if (tx.transaction_type === 'income') {
          cycleValor += tx.amount;
          cycleQtd += tx.quantity;
        }
        // Exits after last exit shouldn't happen, but if they do they're already processed
      }
      cpmAtualValorTotal = cycleValor;
      cpmAtualPontosTotal = cycleQtd;
    }

    const currentCpm = cpmAtualPontosTotal > 0
      ? (cpmAtualValorTotal / cpmAtualPontosTotal) * 1000
      : 0;

    return {
      quantity: saldoQtd,
      total_cost: cpmAtualValorTotal,
      total_points: cpmAtualPontosTotal,
      average_cpm: currentCpm
    };
  };

  // Full account summary for the cards inside each tab
  const getAccountSummary = (account: string) => {
    const stock = calculateStock(account);
    const { incomeTotals } = calculateTotals(account);

    // Saldo em pontos e reais
    const saldoPontos = stock.quantity;
    const saldoReais = saldoPontos > 0 ? saldoPontos * (stock.average_cpm / 1000) : 0;

    // CPM Atual (cycle-based)
    const cpmAtual = stock.average_cpm;
    const cpmAtualValorTotal = stock.total_cost;
    const cpmAtualPontosTotal = stock.total_points;

    // CPM Anual (only year entries, no carryover)
    const cpmAnual = incomeTotals.quantity > 0
      ? (incomeTotals.value / incomeTotals.quantity) * 1000
      : 0;
    const cpmAnualValor = incomeTotals.value;
    const cpmAnualPontos = incomeTotals.quantity;

    return {
      saldoPontos,
      saldoReais,
      cpmAtual,
      cpmAtualValorTotal,
      cpmAtualPontosTotal,
      cpmAnual,
      cpmAnualValor,
      cpmAnualPontos,
    };
  };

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

  // Programas dinâmicos por usuário (vindos de user_point_programs)
  const accounts = userPrograms;
  const accountNames: Record<string, string> = Object.fromEntries(
    KNOWN_POINT_PROGRAMS.map(p => [p.key, p.label])
  );
  userPrograms.forEach(p => {
    if (!accountNames[p]) accountNames[p] = p.charAt(0).toUpperCase() + p.slice(1);
  });

  // Check if user is Sheldon or Luma for international miles access
  const allowedUsers = ['sheldon', 'luma'];
  const userIdentifier = user.nome_completo?.toLowerCase() || user.email?.toLowerCase() || '';
  const isAllowedForInternational = allowedUsers.some(name => userIdentifier.includes(name));

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header with Program Credentials and Navigation */}
        <div className="flex items-start justify-between gap-4">
          {/* Program Credentials - Left aligned */}
          <ProgramCredentials user={user} program={activeAccount} />
          
          {/* Navigation buttons - Right aligned */}
          <div className="flex gap-2">
            <Button 
              onClick={() => setIsEditingUser(true)}
              variant="outline"
            >
              <UserPen className="mr-2 h-4 w-4" />
              Editar Dados
            </Button>
            <Button
              onClick={() => setIsManagingPrograms(true)}
              variant="outline"
            >
              <Settings2 className="mr-2 h-4 w-4" />
              Gerenciar Programas
            </Button>
            <Button className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
              Pontos
            </Button>
            <Button 
              onClick={() => navigate(`/user-milhas/${userId}`)}
              className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90"
            >
              Milhas Nacionais
            </Button>
            {isAllowedForInternational && (
              <Button 
                onClick={() => navigate(`/international-miles/${user.id}`)}
                className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90"
              >
                <Plane className="mr-2 h-4 w-4" />
                Milhas Internacionais
              </Button>
            )}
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
                    placeholder="Filtrar por descrição..."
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
              {activeAccount === 'livelo' && (
                <div className="w-[150px]">
                  <select
                    value={filterTipo}
                    onChange={(e) => setFilterTipo(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option value="TODOS">Todos</option>
                    <option value="ENTRADA">Entrada</option>
                    <option value="SAÍDA">Saída</option>
                  </select>
                </div>
              )}
              <div className="w-[200px]">
                <DatePicker
                  date={filterStartDate}
                  onSelect={(date) => setFilterStartDate(date || null)}
                  placeholder="Data inicial"
                />
              </div>
              <div className="w-[200px]">
                <DatePicker
                  date={filterEndDate}
                  onSelect={(date) => setFilterEndDate(date || null)}
                  placeholder="Data final"
                />
              </div>
              {(filterDescription || filterStartDate || filterEndDate || (activeAccount === 'livelo' && filterTipo !== 'TODOS')) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilterDescription("");
                    setFilterStartDate(null);
                    setFilterEndDate(null);
                    setFilterTipo("TODOS");
                  }}
                >
                  Limpar Filtros
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-between mb-4">
          <div>
            {lastOperation && (
              <Button onClick={handleUndo} variant="undo">
                <Undo2 className="mr-2 h-4 w-4" />
                Desfazer
              </Button>
            )}
          </div>
          {selectedTransactions.length > 0 && (
            <Button
              variant="destructive"
              onClick={() => setIsDeleteConfirmOpen(true)}
            >
              Excluir Selecionados ({selectedTransactions.length})
            </Button>
          )}
        </div>

        <Tabs
          value={activeAccount}
          className="w-full"
          onValueChange={(value) => setActiveAccount(value as any)}
        >
          <TabsList
            className="grid w-full"
            style={{ gridTemplateColumns: `repeat(${Math.max(accounts.length, 1)}, minmax(0, 1fr))` }}
          >
            {accounts.map(acc => (
              <TabsTrigger key={acc} value={acc}>{accountNames[acc]}</TabsTrigger>
            ))}
          </TabsList>

          {/* Unified chronological view for ALL active programs */}
          {accounts.map(account => {
            const summary = getAccountSummary(account);
            const supportsVerification = ['livelo', 'esfera', 'latam', 'smiles', 'azul'].includes(account);
            return (
              <TabsContent key={account} value={account}>
                <div className="mb-4">
                  <ClubeInfo userId={user.id} program={account} />
                </div>
                {supportsVerification && (
                  <div className="mb-4">
                    <AccountVerificationToggle
                      user={user}
                      program={account as 'livelo' | 'esfera'}
                      onUpdate={() => {}}
                    />
                  </div>
                )}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">Saldo Atual em Pontos</p>
                      <p className={`text-xl font-bold ${summary.saldoPontos >= 0 ? 'text-foreground' : 'text-destructive'}`}>
                        {summary.saldoPontos.toLocaleString('pt-BR')} pts
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">Saldo Atual em Reais</p>
                      <p className="text-xl font-bold text-foreground">{formatCurrency(summary.saldoReais)}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">CPM Atual</p>
                      <p className="text-xl font-bold text-foreground">{formatCurrency(summary.cpmAtual)}</p>
                      <div className="mt-2 space-y-0.5">
                        <p className="text-[11px] text-muted-foreground">Valor total: {formatCurrency(summary.cpmAtualValorTotal)}</p>
                        <p className="text-[11px] text-muted-foreground">Pontos totais: {summary.cpmAtualPontosTotal.toLocaleString('pt-BR')} pts</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">CPM Anual</p>
                      <p className="text-xl font-bold text-foreground">{formatCurrency(summary.cpmAnual)}</p>
                      <div className="mt-2 space-y-0.5">
                        <p className="text-[11px] text-muted-foreground">Entradas em R$: {formatCurrency(summary.cpmAnualValor)}</p>
                        <p className="text-[11px] text-muted-foreground">Pontos de entrada: {summary.cpmAnualPontos.toLocaleString('pt-BR')} pts</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                <Card className="mb-4">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle>Movimentações {accountNames[account]}</CardTitle>
                      <div className="flex gap-2">
                        <Button onClick={() => {
                          setEditingTransaction(undefined);
                          setAddingTransactionType('income');
                          setIsAddingTransaction(true);
                        }} className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
                          <Plus className="mr-2 h-4 w-4" />
                          Adicionar Entrada
                        </Button>
                        <Button onClick={() => {
                          setEditingTransaction(undefined);
                          setAddingTransactionType('expense');
                          setIsAddingTransaction(true);
                        }} className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
                          <Plus className="mr-2 h-4 w-4" />
                          Adicionar Saída
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
                <LiveloMovimentacoes
                  transactions={transactions}
                  carryOver={getCarryOverBalance(account)}
                  selectedYear={selectedYear}
                  filterDescription={filterDescription}
                  filterStartDate={filterStartDate ? format(filterStartDate, "yyyy-MM-dd") : null}
                  filterEndDate={filterEndDate ? format(filterEndDate, "yyyy-MM-dd") : null}
                  filterTipo={filterTipo}
                  selectedTransactions={selectedTransactions}
                  userId={userId!}
                  account={account}
                  onToggleTransaction={handleToggleTransaction}
                  onToggleSelectAll={(ids, allSelected) => {
                    if (allSelected) {
                      setSelectedTransactions(prev => prev.filter(id => !ids.includes(id)));
                    } else {
                      setSelectedTransactions(prev => [...new Set([...prev, ...ids])]);
                    }
                  }}
                  onEditTransaction={handleEditTransaction}
                  onDeleteTransaction={(tx) => setDeleteTransaction(tx)}
                  onDuplicateTransaction={handleDuplicateTransaction}
                  onCarryOverSaved={() => { loadAdjustments(); }}
                />
              </TabsContent>
            );
          })}
        </Tabs>

        {/* Add Transaction Dialog */}
        <Dialog open={isAddingTransaction} onOpenChange={setIsAddingTransaction}>
          <DialogContent className="max-w-lg max-h-[90vh] p-0">
            <div className="p-6 pb-0">
              <DialogTitle>Adicionar Nova Transação</DialogTitle>
            </div>
            <ScrollArea className="max-h-[75vh] px-6 pb-6">
              <TransactionForm
                userId={userId!}
                initialTransactionType={addingTransactionType}
                defaultCpm={addingTransactionType === 'expense' ? calculateStock(activeAccount).average_cpm : undefined}
                availablePrograms={userPrograms}
                defaultAccount={activeAccount}
                onTransactionAdded={() => {
                  fetchUserAndTransactions();
                  setIsAddingTransaction(false);
                }}
              />
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Edit Transaction Dialog */}
        <Dialog open={!!editingTransaction} onOpenChange={() => setEditingTransaction(undefined)}>
          <DialogContent className="max-w-lg max-h-[90vh] p-0">
            <div className="p-6 pb-0">
              <DialogTitle>Editar Transação</DialogTitle>
            </div>
            <ScrollArea className="max-h-[75vh] px-6 pb-6">
              {editingTransaction && (
                <TransactionForm
                  userId={userId!}
                  editingTransaction={editingTransaction}
                  availablePrograms={userPrograms}
                  onTransactionAdded={() => {
                    fetchUserAndTransactions();
                    setEditingTransaction(undefined);
                  }}
                  onCancel={() => setEditingTransaction(undefined)}
                />
              )}
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Delete Single Transaction Confirmation Dialog */}
        <AlertDialog open={!!deleteTransaction} onOpenChange={() => setDeleteTransaction(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir esta transação?
                Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteSingleTransaction}>
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Multiple Transactions Confirmation Dialog */}
        <AlertDialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir {selectedTransactions.length} transação(ões) selecionada(s)?
                Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteTransactions}>
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Multiple Transactions Confirmation Dialog */}
        <AlertDialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir {selectedTransactions.length} transação(ões) selecionada(s)?
                Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteTransactions}>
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
                fetchUserAndTransactions();
              }}
              onCancel={() => setIsEditingUser(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Manage Point Programs Dialog */}
        <PointProgramsManager
          userId={userId!}
          open={isManagingPrograms}
          onOpenChange={setIsManagingPrograms}
          onSaved={() => { loadUserPrograms(); }}
        />
      </div>
    </MainLayout>
  );
};

export default UserPontos;