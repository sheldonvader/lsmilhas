import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Transaction, User } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TransactionForm } from "./TransactionForm";
import { ArrowLeft, Edit, Plus, Trash2, Plane, Undo2, Search, X, UserPen } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useUndoOperation } from "@/hooks/useUndoOperation";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { format } from "date-fns";
import { YearSelector } from "./YearSelector";
import { ProgramCredentials } from "./ProgramCredentials";
import { ClubeInfo } from "./ClubeInfo";
import { AccountVerificationToggle } from "./AccountVerificationToggle";
import { UserForm } from "./UserForm";
import { MilhasMovimentacoes } from "./MilhasMovimentacoes";
import { calculateClosingBalance, loadCarryOverAdjustment, getEffectiveCarryOver } from "@/lib/carryOverUtils";

import { useSellers } from "@/hooks/useSellers";



interface UserTransactionsProps {
  user: User;
  onClose: () => void;
}

export function UserTransactions({ user, onClose }: UserTransactionsProps) {
  const navigate = useNavigate();
  const { lastOperation, recordOperation, undoLastOperation } = useUndoOperation();
  const { sellers, getSellerName, fetchSellers } = useSellers();
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [isAddingTransaction, setIsAddingTransaction] = useState(false);
  const [addingTransactionType, setAddingTransactionType] = useState<'income' | 'expense'>('income');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>(undefined);
  const [deleteTransaction, setDeleteTransaction] = useState<Transaction | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedTransactions, setSelectedTransactions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState<Record<string, number>>({});
  const [itemsPerPage] = useState(10);
  const [filterDescription, setFilterDescription] = useState("");
  const [filterStartDate, setFilterStartDate] = useState<Date | null>(null);
  const [filterEndDate, setFilterEndDate] = useState<Date | null>(null);
  const [filterTipo, setFilterTipo] = useState<string>("TODOS");
  const [activeTab, setActiveTab] = useState<string>("latam");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [currentUser, setCurrentUser] = useState<User>(user);
  

  // Manual carry-over adjustments state
  const [carryOverAdjustments, setCarryOverAdjustments] = useState<Record<string, { quantity: number; value: number } | null>>({});

  const loadAdjustments = useCallback(async () => {
    const adjustments: Record<string, { quantity: number; value: number } | null> = {};
    for (const acct of ['latam', 'smiles', 'azul']) {
      adjustments[acct] = await loadCarryOverAdjustment(user.id, acct, selectedYear);
    }
    setCarryOverAdjustments(adjustments);
  }, [user.id, selectedYear]);

  useEffect(() => {
    loadAdjustments();
  }, [loadAdjustments]);

  const availableYears = useMemo(() => {
    const years = new Set<number>();
    allTransactions.forEach(t => {
      const year = new Date(t.transaction_date + 'T00:00:00').getFullYear();
      years.add(year);
    });
    years.add(new Date().getFullYear());
    return Array.from(years).sort((a, b) => b - a);
  }, [allTransactions]);

  const getCarryOverBalance = (account: string) => {
    const calculated = calculateClosingBalance(allTransactions, account, selectedYear, true);
    const manual = carryOverAdjustments[account] || null;
    const effective = getEffectiveCarryOver(calculated, manual);
    return { points: effective.points, value: effective.value, isManual: effective.isManual };
  };

  const transactions = useMemo(() => {
    return allTransactions.filter(t => {
      const year = new Date(t.transaction_date + 'T00:00:00').getFullYear();
      return year === selectedYear;
    });
  }, [allTransactions, selectedYear]);

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .in("account", ["latam", "smiles", "azul"])
        .order("transaction_date", { ascending: false });

      if (error) throw error;

      setAllTransactions((data || []) as Transaction[]);
    } catch (error) {
      toast.error("Erro ao carregar transações");
      console.error("Erro ao carregar transações:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [user.id]);

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction);
  };

  const handleDuplicateTransaction = async (transaction: Transaction) => {
    try {
      const { id, created_at, ...rest } = transaction as any;
      const { error } = await supabase.from("transactions").insert([rest]);
      if (error) throw error;
      toast.success("Transação duplicada com sucesso!");
      fetchTransactions();
    } catch (error) {
      console.error("Erro ao duplicar transação:", error);
      toast.error("Erro ao duplicar transação");
    }
  };

  const handleDeleteTransactions = async () => {
    try {
      const transactionsToDelete = transactions.filter(t => selectedTransactions.includes(t.id));
      
      const { error } = await supabase
        .from("transactions")
        .delete()
        .in("id", selectedTransactions);

      if (error) throw error;

      if (transactionsToDelete.length > 0) {
        recordOperation({ 
          type: 'delete', 
          table: 'transactions', 
          data: transactionsToDelete[transactionsToDelete.length - 1] 
        });
      }

      toast.success(`${selectedTransactions.length} transações foram excluídas com sucesso`);
      fetchTransactions();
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

  const handleSelectTransaction = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedTransactions((prev) => [...prev, id]);
    } else {
      setSelectedTransactions((prev) => prev.filter((txId) => txId !== id));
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

  const formatQuantity = (quantity: number) => {
    return new Intl.NumberFormat("pt-BR").format(quantity);
  };

  const getAccountExpenseTransactions = (account: string) => {
    let filtered = transactions.filter(t => t.account === account && t.transaction_type === 'expense');
    
    if (filterDescription) {
      filtered = filtered.filter(t => 
        t.source_destination?.toLowerCase().includes(filterDescription.toLowerCase()) ||
        t.observation?.toLowerCase().includes(filterDescription.toLowerCase())
      );
    }
    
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
      if (dateA !== dateB) return dateB - dateA;
      return 0;
    });
  };

  // Replica do CPM Anual exibido no card (média ponderada das ENTRADAS do ano + carryover)
  const getCpmAnual = (account: string): number => {
    const carry = getCarryOverBalance(account);
    let totalQty = carry.points > 0 ? carry.points : 0;
    let totalVal = carry.points > 0 ? carry.value : 0;
    transactions
      .filter(t => t.account === account && t.transaction_type === 'income')
      .forEach(t => {
        totalQty += t.quantity;
        totalVal += t.amount;
      });
    return totalQty > 0 ? (totalVal / totalQty) * 1000 : 0;
  };

  const getPaginatedExpenses = (expenseTransactions: Transaction[], account: string) => {
    const pageKey = `${account}-expense`;
    const page = currentPage[pageKey] || 1;
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return expenseTransactions.slice(startIndex, endIndex);
  };

  const getTotalPages = (totalItems: number) => {
    return Math.ceil(totalItems / itemsPerPage);
  };

  const handlePageChange = (account: string, type: string, page: number) => {
    const pageKey = `${account}-${type}`;
    setCurrentPage(prev => ({ ...prev, [pageKey]: page }));
  };

  const allAccounts = ['latam', 'smiles', 'azul'] as const;
  const accountNames = {
    latam: 'Latam',
    smiles: 'Smiles',
    azul: 'Azul'
  };
  // Apenas programas marcados para esse usuário
  const accounts = allAccounts.filter(a => {
    if (a === 'latam') return (currentUser as any).has_latam === true;
    if (a === 'smiles') return (currentUser as any).has_smiles === true;
    if (a === 'azul') return (currentUser as any).has_azul === true;
    return false;
  });

  // Garante que activeTab é um programa disponível
  useEffect(() => {
    if (accounts.length > 0 && !accounts.includes(activeTab as any)) {
      setActiveTab(accounts[0]);
    }
  }, [accounts, activeTab]);

  // Check if user is Sheldon or Luma for international miles access
  const allowedUsers = ['sheldon', 'luma'];
  const userIdentifier = user.nome_completo?.toLowerCase() || user.email?.toLowerCase() || '';
  const isAllowedForInternational = allowedUsers.some(name => userIdentifier.includes(name));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <ProgramCredentials user={user} program={activeTab} />
        
        <div className="flex gap-2">
          <Button 
            onClick={() => setIsEditingUser(true)}
            variant="outline"
          >
            <UserPen className="mr-2 h-4 w-4" />
            Editar Dados
          </Button>
          <Button className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
            Milhas Nacionais
          </Button>
          <Button 
            onClick={() => navigate(`/user-pontos/${currentUser.id}`)}
            className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90"
          >
            Pontos
          </Button>
          {isAllowedForInternational && (
            <Button 
              onClick={() => navigate(`/international-miles/${currentUser.id}`)}
              className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90"
            >
              Milhas Internacionais
            </Button>
          )}
          <Button onClick={() => navigate("/")} className="bg-[hsl(var(--table-header))] text-[hsl(var(--table-header-foreground))] hover:bg-[hsl(var(--table-header))]/90">
            Painel Geral
          </Button>
        </div>
      </div>

      {/* Year Selector */}
      <div className="flex items-center mb-4">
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
            {(filterDescription || filterStartDate || filterEndDate || filterTipo !== 'TODOS') && (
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
        <div className="flex gap-2">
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

      {accounts.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Este usuário não possui programas de milhas ativos. Edite o cadastro para ativar.
          </CardContent>
        </Card>
      ) : (
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${accounts.length}, minmax(0, 1fr))` }}>
          {accounts.map(a => (
            <TabsTrigger key={a} value={a}>{accountNames[a]}</TabsTrigger>
          ))}
        </TabsList>

        {accounts.map(account => {
          const expenseTransactions = getAccountExpenseTransactions(account);
          
          return (
            <TabsContent key={account} value={account}>
              <div className="space-y-6">
                <ClubeInfo userId={currentUser.id} program={account} />
                <AccountVerificationToggle 
                  user={user} 
                  program={account as 'latam' | 'smiles' | 'azul'} 
                  onUpdate={() => {}}
                />

                {/* Action buttons */}
                <Card>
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

                {/* Unified Movimentações Table */}
                <MilhasMovimentacoes
                  transactions={transactions}
                  allTransactions={allTransactions}
                  account={account}
                  carryOver={getCarryOverBalance(account)}
                  selectedYear={selectedYear}
                  filterDescription={filterDescription}
                  filterStartDate={filterStartDate ? format(filterStartDate, "yyyy-MM-dd") : null}
                  filterEndDate={filterEndDate ? format(filterEndDate, "yyyy-MM-dd") : null}
                  filterTipo={filterTipo}
                  selectedTransactions={selectedTransactions}
                  userId={user.id}
                  latamBonusPercent={(user as any).latam_bonus_percent ?? 35}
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

                {/* Detailed Expense Table */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-foreground">
                      Saídas Detalhadas - {accountNames[account]}
                    </CardTitle>
                  </CardHeader>
                  <CardContent padding="none">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))]" style={{ fontSize: '16px' }}>
                          <TableHead className="w-12 text-[hsl(var(--table-header-foreground))] font-bold">
                            <Checkbox 
                              checked={expenseTransactions.length > 0 && expenseTransactions.every(t => selectedTransactions.includes(t.id))}
                              onCheckedChange={(checked) => {
                                expenseTransactions.forEach(t => handleSelectTransaction(t.id, !!checked));
                              }}
                              aria-label="Selecionar todas as saídas"
                            />
                          </TableHead>
                          <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Data</TableHead>
                          <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Hora</TableHead>
                          <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Destino</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Qtd Pontos</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">CPM Venda</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Valor</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">CPM Custo</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Custo</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">TxEmb</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Lucro</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Passagem</TableHead>
                          <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Pax</TableHead>
                          <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Vendedor</TableHead>
                          <TableHead className="w-20 text-[hsl(var(--table-header-foreground))] font-bold">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getPaginatedExpenses(expenseTransactions, account).map((transaction) => {
                          const valor = transaction.cpm * transaction.quantity * 0.001;
                          const custo = (transaction.cpm_custo || transaction.cpm) * transaction.quantity * 0.001;
                          const txemb = transaction.txemb || 0;
                          const lucro = valor - custo;
                          const passagem = valor + txemb;
                          const pax = transaction.pax ?? 0;
                          
                          const isLucroNegativo = lucro < 0;
                          
                          return (
                            <TooltipProvider key={transaction.id}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <TableRow 
                                    className={transaction.observation ? "cursor-help" : ""}
                                    style={{ fontSize: '15px' }}
                                  >
                                    <TableCell>
                                      <Checkbox 
                                        checked={selectedTransactions.includes(transaction.id)}
                                        onCheckedChange={(checked) => handleSelectTransaction(transaction.id, !!checked)}
                                        aria-label={`Selecionar transação para ${transaction.source_destination}`}
                                      />
                                    </TableCell>
                                    {(() => {
                                      const isCancelada = /cancel/i.test(transaction.source_destination || '');
                                      const baseColor = isCancelada ? '#9ca3af' : '#e5e7eb';
                                      return (
                                        <>
                                          <TableCell style={{ color: baseColor }}>{formatDate(transaction.transaction_date)}</TableCell>
                                          <TableCell style={{ color: baseColor }}>{formatTime(transaction.created_at)}</TableCell>
                                          <TableCell style={{ color: baseColor }}>{transaction.source_destination}</TableCell>
                                          <TableCell className="text-right" style={{ color: baseColor }}>{formatQuantity(transaction.quantity)}</TableCell>
                                          <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(transaction.cpm)}</TableCell>
                                          <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(valor)}</TableCell>
                                          <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(transaction.cpm_custo || 0)}</TableCell>
                                          <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(custo)}</TableCell>
                                          <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(txemb)}</TableCell>
                                          <TableCell className="text-right" style={{ color: isLucroNegativo ? '#ef4444' : '#22c55e', fontWeight: 600 }}>{formatCurrency(lucro)}</TableCell>
                                          <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(passagem)}</TableCell>
                                          <TableCell className="text-right" style={{ color: baseColor }}>{pax}</TableCell>
                                        </>
                                      );
                                    })()}
                                    <TableCell className="text-foreground">
                                      {getSellerName((transaction as any).seller_id) || "-"}
                                    </TableCell>
                                    <TableCell>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleEditTransaction(transaction)}
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                </TooltipTrigger>
                                {transaction.observation && (
                                  <TooltipContent>
                                    <p>{transaction.observation}</p>
                                  </TooltipContent>
                                )}
                              </Tooltip>
                            </TooltipProvider>
                          );
                        })}
                        {/* Total row for expenses */}
                        {expenseTransactions.length > 0 && (
                          <TableRow className="font-bold bg-muted/50" style={{fontSize: '15pt'}}>
                            {/* Checkbox */}
                            <TableCell></TableCell>
                            {/* Data */}
                            <TableCell className="text-foreground font-bold">TOTAL</TableCell>
                            {/* Hora */}
                            <TableCell></TableCell>
                            {/* Destino */}
                            <TableCell></TableCell>
                            {/* Qtd Pontos */}
                            <TableCell className="text-right text-foreground font-bold">
                              {formatQuantity(expenseTransactions.reduce((sum, t) => sum + (t.base_quantity || t.quantity), 0))}
                            </TableCell>
                            {/* CPM Venda */}
                            <TableCell></TableCell>
                            {/* Valor */}
                            <TableCell className="text-right text-foreground font-bold">
                              {formatCurrency(expenseTransactions.reduce((sum, t) => sum + (t.cpm * t.quantity * 0.001), 0))}
                            </TableCell>
                            {/* CPM Custo */}
                            <TableCell></TableCell>
                            {/* Custo */}
                            <TableCell className="text-right text-foreground font-bold">
                              {formatCurrency(expenseTransactions.reduce((sum, t) => sum + ((t.cpm_custo || t.cpm) * t.quantity * 0.001), 0))}
                            </TableCell>
                            {/* TxEmb */}
                            <TableCell className="text-right text-foreground font-bold">
                              {formatCurrency(expenseTransactions.reduce((sum, t) => sum + (t.txemb || 0), 0))}
                            </TableCell>
                            {/* Lucro */}
                            <TableCell className="text-right text-foreground font-bold">
                              {formatCurrency(expenseTransactions.reduce((sum, t) => {
                                const valor = t.cpm * t.quantity * 0.001;
                                const custo = (t.cpm_custo || t.cpm) * t.quantity * 0.001;
                                return sum + (valor - custo);
                              }, 0))}
                            </TableCell>
                            {/* Passagem */}
                            <TableCell className="text-right text-foreground font-bold">
                              {formatCurrency(expenseTransactions.reduce((sum, t) => sum + (t.cpm * t.quantity * 0.001) + (t.txemb || 0), 0))}
                            </TableCell>
                            {/* Pax */}
                            <TableCell className="text-right text-foreground font-bold">
                              {expenseTransactions.reduce((sum, t) => sum + (t.pax ?? 0), 0)}
                            </TableCell>
                            {/* Vendedor */}
                            <TableCell></TableCell>
                            {/* Ações */}
                            <TableCell></TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                    {expenseTransactions.length > itemsPerPage && (
                      <div className="mt-4">
                        <Pagination>
                          <PaginationContent>
                            {(currentPage[`${account}-expense`] || 1) > 1 && (
                              <PaginationItem>
                                <PaginationPrevious 
                                  onClick={() => handlePageChange(account, 'expense', (currentPage[`${account}-expense`] || 1) - 1)}
                                />
                              </PaginationItem>
                            )}
                            {Array.from({ length: getTotalPages(expenseTransactions.length) }, (_, i) => i + 1).map((page) => (
                              <PaginationItem key={page}>
                                <PaginationLink 
                                  onClick={() => handlePageChange(account, 'expense', page)}
                                  isActive={page === (currentPage[`${account}-expense`] || 1)}
                                >
                                  {page}
                                </PaginationLink>
                              </PaginationItem>
                            ))}
                            {(currentPage[`${account}-expense`] || 1) < getTotalPages(expenseTransactions.length) && (
                              <PaginationItem>
                                <PaginationNext 
                                  onClick={() => handlePageChange(account, 'expense', (currentPage[`${account}-expense`] || 1) + 1)}
                                />
                              </PaginationItem>
                            )}
                          </PaginationContent>
                        </Pagination>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Detailed Expense Table - CPM Anual como custo */}
                {(() => {
                  const cpmAnual = getCpmAnual(account);
                  return (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-foreground">
                          Saídas Detalhadas (CPM Anual) - {accountNames[account]}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          Mesma tabela acima, porém o CPM de Custo é substituído pelo CPM Anual da conta ({formatCurrency(cpmAnual)}).
                        </p>
                      </CardHeader>
                      <CardContent padding="none">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))]" style={{ fontSize: '16px' }}>
                              <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Data</TableHead>
                              <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Hora</TableHead>
                              <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Destino</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Qtd Pontos</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">CPM Venda</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Valor</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">CPM Custo (Anual)</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Custo</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">TxEmb</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Lucro</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Passagem</TableHead>
                              <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Pax</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {expenseTransactions.map((transaction) => {
                              const isVenda = (transaction.source_destination || '').trim().toLowerCase() === 'venda';
                              const qty = transaction.base_quantity || transaction.quantity;
                              const valor = transaction.cpm * qty * 0.001;
                              const custo = cpmAnual * qty * 0.001;
                              const txemb = transaction.txemb || 0;
                              const lucro = isVenda ? valor - custo : 0;
                              const passagem = valor + txemb;
                              const pax = transaction.pax ?? 0;
                              const isLucroNegativo = lucro < 0;
                              const isCancelada = /cancel/i.test(transaction.source_destination || '');
                              const baseColor = isCancelada ? '#9ca3af' : '#e5e7eb';

                              return (
                                <TableRow key={transaction.id} style={{ fontSize: '15px' }}>
                                  <TableCell style={{ color: baseColor }}>{formatDate(transaction.transaction_date)}</TableCell>
                                  <TableCell style={{ color: baseColor }}>{formatTime(transaction.created_at)}</TableCell>
                                  <TableCell style={{ color: baseColor }}>{transaction.source_destination}</TableCell>
                                  <TableCell className="text-right" style={{ color: baseColor }}>{formatQuantity(qty)}</TableCell>
                                  <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(transaction.cpm)}</TableCell>
                                  <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(valor)}</TableCell>
                                  <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(cpmAnual)}</TableCell>
                                  <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(custo)}</TableCell>
                                  <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(txemb)}</TableCell>
                                  <TableCell className="text-right" style={{ color: isVenda ? (isLucroNegativo ? '#ef4444' : '#22c55e') : '#6b7280', fontWeight: 600 }}>{isVenda ? formatCurrency(lucro) : '-'}</TableCell>
                                  <TableCell className="text-right" style={{ color: baseColor }}>{formatCurrency(passagem)}</TableCell>
                                  <TableCell className="text-right" style={{ color: baseColor }}>{pax}</TableCell>
                                </TableRow>
                              );
                            })}
                            {expenseTransactions.length > 0 && (() => {
                              const vendas = expenseTransactions.filter(t => (t.source_destination || '').trim().toLowerCase() === 'venda');
                              const totalQty = expenseTransactions.reduce((s, t) => s + (t.base_quantity || t.quantity), 0);
                              const totalValor = expenseTransactions.reduce((s, t) => s + t.cpm * (t.base_quantity || t.quantity) * 0.001, 0);
                              const vendaQty = vendas.reduce((s, t) => s + (t.base_quantity || t.quantity), 0);
                              const vendaValor = vendas.reduce((s, t) => s + t.cpm * (t.base_quantity || t.quantity) * 0.001, 0);
                              const vendaCusto = cpmAnual * vendaQty * 0.001;
                              const totalCusto = cpmAnual * totalQty * 0.001;
                              const totalTx = expenseTransactions.reduce((s, t) => s + (t.txemb || 0), 0);
                              const totalLucro = vendaValor - vendaCusto;
                              const totalPax = expenseTransactions.reduce((s, t) => s + (t.pax ?? 0), 0);
                              return (
                                <TableRow className="font-bold bg-muted/50" style={{ fontSize: '15pt' }}>
                                  <TableCell className="text-foreground font-bold">TOTAL</TableCell>
                                  <TableCell></TableCell>
                                  <TableCell></TableCell>
                                  <TableCell className="text-right text-foreground font-bold">{formatQuantity(totalQty)}</TableCell>
                                  <TableCell></TableCell>
                                  <TableCell className="text-right text-foreground font-bold">{formatCurrency(totalValor)}</TableCell>
                                  <TableCell className="text-right text-foreground font-bold">{formatCurrency(cpmAnual)}</TableCell>
                                  <TableCell className="text-right text-foreground font-bold">{formatCurrency(totalCusto)}</TableCell>
                                  <TableCell className="text-right text-foreground font-bold">{formatCurrency(totalTx)}</TableCell>
                                  <TableCell className="text-right font-bold" style={{ color: totalLucro < 0 ? '#ef4444' : '#22c55e' }}>{formatCurrency(totalLucro)}</TableCell>
                                  <TableCell className="text-right text-foreground font-bold">{formatCurrency(totalValor + totalTx)}</TableCell>
                                  <TableCell className="text-right text-foreground font-bold">{totalPax}</TableCell>
                                </TableRow>
                              );
                            })()}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  );
                })()}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
      )}

      {/* Add Transaction Dialog */}
      <Dialog open={isAddingTransaction} onOpenChange={setIsAddingTransaction}>
        <DialogContent className="max-w-lg max-h-[90vh] p-0">
          <div className="p-6 pb-0">
            <DialogTitle>Adicionar Nova Transação</DialogTitle>
          </div>
          <ScrollArea className="max-h-[75vh] px-6 pb-6">
            <TransactionForm
              userId={user.id}
              initialTransactionType={addingTransactionType}
              defaultAccount={activeTab}
              onTransactionAdded={() => {
                fetchTransactions();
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
                userId={user.id}
                editingTransaction={editingTransaction}
                onTransactionAdded={() => {
                  fetchTransactions();
                  setEditingTransaction(undefined);
                }}
                onCancel={() => setEditingTransaction(undefined)}
              />
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Delete Single Transaction Confirmation */}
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

      {/* Delete Multiple Transactions Confirmation */}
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
            editingUser={currentUser}
            onUserAdded={async () => {
              const { data } = await supabase
                .from("users")
                .select("*")
                .eq("id", currentUser.id)
                .single();
              if (data) setCurrentUser(data as User);
              setIsEditingUser(false);
            }}
            onCancel={() => setIsEditingUser(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
