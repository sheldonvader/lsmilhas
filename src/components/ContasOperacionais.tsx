import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Input } from "./ui/input";
import { Search, X, CheckCircle2, AlertCircle, UserCheck, UserX, AlertTriangle } from "lucide-react";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { format, startOfMonth, endOfMonth, isWithinInterval, differenceInYears } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";

import { User } from "@/types";
import { Transaction } from "@/types";

interface InternationalMilesRecord {
  id: string;
  user_id: string;
  transaction_type: string;
  transaction_date: string;
  net_profit?: number;
}

interface UserSummary {
  userId: string;
  userName: string;
  isActive: boolean;
  latamActive: boolean;
  latamBalance: number;
  smilesBalance: number;
  azulBalance: number;
  liveloBalance: number;
  esferaBalance: number;
  hasLatam: boolean;
  hasSmiles: boolean;
  hasAzul: boolean;
  hasLivelo: boolean;
  hasEsfera: boolean;
  latamPax: number;
  smilesPax: number;
  azulPax: number;
  totalProfit: number;
  latamVerificado: boolean;
  smilesVerificado: boolean;
  azulVerificado: boolean;
  liveloVerificado: boolean;
  esferaVerificado: boolean;
  latamBonusPercent: number;
  latamBonusCap: number;
  latamMonthlyLimit: number;
  latamMonthlyUsed: number;
  latamMonthlyPct: number;
  latamEnvioCompleto: boolean;
}

interface ContasOperacionaisProps {
  onSelectUser?: (user: User) => void;
}

export function ContasOperacionais({ onSelectUser }: ContasOperacionaisProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [internationalMiles, setInternationalMiles] = useState<InternationalMilesRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterName, setFilterName] = useState("");
  const [selectedMonth, setSelectedMonth] = useState<string>("all");

  useEffect(() => {
    fetchUserSummaries();
  }, []);

  const fetchUserSummaries = async () => {
    try {
      setIsLoading(true);

      const { data: usersData, error: usersError } = await supabase
        .from("users")
        .select("*");

      if (usersError) throw usersError;

      let allTransactionsData: any[] = [];
      let from = 0;
      const pageSize = 1000;
      let hasMore = true;

      while (hasMore) {
        const { data: transactions, error: transactionsError } = await supabase
          .from("transactions")
          .select("*")
          .range(from, from + pageSize - 1);

        if (transactionsError) throw transactionsError;

        if (transactions && transactions.length > 0) {
          allTransactionsData = [...allTransactionsData, ...transactions];
          from += pageSize;
          hasMore = transactions.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const { data: intMilesData, error: intMilesError } = await supabase
        .from("international_miles")
        .select("id, user_id, transaction_type, transaction_date, net_profit");

      if (intMilesError) throw intMilesError;

      setUsers(usersData);
      setAllTransactions((allTransactionsData || []) as Transaction[]);
      setInternationalMiles((intMilesData || []) as InternationalMilesRecord[]);
    } catch (error) {
      console.error('Erro ao buscar resumo dos usuários:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do painel geral",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    allTransactions.forEach(t => {
      if (t.transaction_date) {
        const date = new Date(t.transaction_date + 'T00:00:00');
        const monthKey = format(date, 'yyyy-MM');
        months.add(monthKey);
      }
    });
    return Array.from(months).sort().reverse();
  }, [allTransactions]);

  const filteredSummaries = useMemo(() => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const monthStartNow = startOfMonth(today);
    const monthEndNow = endOfMonth(today);
    
    return users.map(user => {
      const userTransactions = allTransactions.filter(t => t.user_id === user.id);
      const userIntMiles = internationalMiles.filter(m => m.user_id === user.id);
      
      const balances = { latam: 0, smiles: 0, azul: 0, livelo: 0, esfera: 0 };
      const pax = { latam: 0, smiles: 0, azul: 0 };

      let transactionsForProfit = userTransactions;
      let intMilesForProfit = userIntMiles;
      
      if (selectedMonth !== 'all') {
        const [year, month] = selectedMonth.split('-').map(Number);
        const monthStart = startOfMonth(new Date(year, month - 1));
        const monthEnd = endOfMonth(new Date(year, month - 1));
        
        transactionsForProfit = userTransactions.filter(t => {
          const txDate = new Date(t.transaction_date + 'T00:00:00');
          return isWithinInterval(txDate, { start: monthStart, end: monthEnd });
        });
        
        intMilesForProfit = userIntMiles.filter(m => {
          const txDate = new Date(m.transaction_date + 'T00:00:00');
          return isWithinInterval(txDate, { start: monthStart, end: monthEnd });
        });
      }

      let totalProfit = 0;

      userTransactions.forEach(transaction => {
        const account = transaction.account as keyof typeof balances;
        if (transaction.transaction_type === 'income') {
          balances[account] += transaction.quantity;
        } else {
          balances[account] -= transaction.quantity;
        }
      });
      
      userTransactions.forEach(transaction => {
        if (transaction.transaction_type === 'expense') {
          const account = transaction.account;
          const txDate = new Date(transaction.transaction_date + 'T00:00:00');
          const paxCount = transaction.pax || 0;
          
          if (account === 'latam') {
            if (differenceInYears(today, txDate) < 1) pax.latam += paxCount;
          } else if (account === 'smiles') {
            if (txDate.getFullYear() === currentYear) pax.smiles += paxCount;
          } else if (account === 'azul') {
            pax.azul += paxCount;
          }
        }
      });

      transactionsForProfit.forEach(transaction => {
        if (transaction.transaction_type === 'expense') {
          if (['latam', 'smiles', 'azul'].includes(transaction.account)) {
            const custoTotal = (transaction.quantity * (transaction.cpm_custo || 0)) / 1000;
            totalProfit += transaction.amount - custoTotal;
          }
        }
      });
      
      intMilesForProfit.forEach(record => {
        if (record.transaction_type === 'exit' && record.net_profit) {
          totalProfit += record.net_profit;
        }
      });

      // LATAM bonus monthly limit calculation
      const latamActive = (user as any).latam_active !== false;
      const latamBonusPercent = (user as any).latam_bonus_percent ?? 35;
      const latamBonusCap = 30000;
      const latamMonthlyLimit = Math.floor(latamBonusCap / (latamBonusPercent / 100));
      const latamMonthlyUsed = userTransactions.reduce((sum, t) => {
        if (t.transaction_type !== 'expense') return sum;
        if (!['livelo', 'esfera', 'c6', 'uau'].includes(t.account)) return sum;
        const txDate = new Date(t.transaction_date + 'T00:00:00');
        if (!isWithinInterval(txDate, { start: monthStartNow, end: monthEndNow })) return sum;
        const fields = [
          t.source_destination || '',
          (t as any).observation || '',
        ].join(' ').toLowerCase();
        if (fields.includes('promo-mes-clube')) return sum + (t.quantity || 0);
        return sum;
      }, 0);
      const latamMonthlyPct = latamMonthlyLimit > 0 ? (latamMonthlyUsed / latamMonthlyLimit) * 100 : 0;
      const latamEnvioCompleto = (user as any).has_latam === true && latamActive && latamMonthlyLimit > 0 && latamMonthlyUsed >= latamMonthlyLimit;

      return {
        userId: user.id,
        userName: user.nome_completo || 'Nome não informado',
        isActive: user.is_active !== false,
        latamActive,
        latamBalance: balances.latam,
        smilesBalance: balances.smiles,
        azulBalance: balances.azul,
        liveloBalance: balances.livelo,
        esferaBalance: balances.esfera,
        hasLatam: (user as any).has_latam === true,
        hasSmiles: (user as any).has_smiles === true,
        hasAzul: (user as any).has_azul === true,
        hasLivelo: (user as any).has_livelo === true,
        hasEsfera: (user as any).has_esfera === true,
        latamPax: pax.latam,
        smilesPax: pax.smiles,
        azulPax: pax.azul,
        totalProfit,
        latamVerificado: user.latam_verificado ?? false,
        smilesVerificado: user.smiles_verificado ?? false,
        azulVerificado: user.azul_verificado ?? false,
        liveloVerificado: user.livelo_verificado ?? false,
        esferaVerificado: user.esfera_verificado ?? false,
        latamBonusPercent,
        latamBonusCap,
        latamMonthlyLimit,
        latamMonthlyUsed,
        latamMonthlyPct,
        latamEnvioCompleto,
      };
    });
  }, [users, allTransactions, internationalMiles, selectedMonth]);

  const formatNumber = (num: number) => new Intl.NumberFormat('pt-BR').format(num);
  const formatCurrency = (num: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);

  const handleUserClick = (userId: string) => {
    if (onSelectUser) {
      const selectedUser = users.find(user => user.id === userId);
      if (selectedUser) onSelectUser(selectedUser);
    }
  };

  const displayedSummaries = filteredSummaries
    .filter(user => user.userName.toLowerCase().includes(filterName.toLowerCase()))
    .sort((a, b) => a.userName.localeCompare(b.userName, 'pt-BR'));

  const activeSummaries = displayedSummaries.filter(u => u.isActive);
  const inactiveSummaries = displayedSummaries.filter(u => !u.isActive);

  const activeComEnvio = activeSummaries.filter(u => !u.latamEnvioCompleto);
  const activeEnvioCompleto = activeSummaries.filter(u => u.latamEnvioCompleto);

  const calcTotals = (list: UserSummary[]) => list.reduce((acc, user) => ({
    latamBalance: acc.latamBalance + user.latamBalance,
    smilesBalance: acc.smilesBalance + user.smilesBalance,
    azulBalance: acc.azulBalance + user.azulBalance,
    liveloBalance: acc.liveloBalance + user.liveloBalance,
    esferaBalance: acc.esferaBalance + user.esferaBalance,
    latamPax: acc.latamPax + user.latamPax,
    smilesPax: acc.smilesPax + user.smilesPax,
    azulPax: acc.azulPax + user.azulPax,
    totalProfit: acc.totalProfit + user.totalProfit
  }), {
    latamBalance: 0, smilesBalance: 0, azulBalance: 0, liveloBalance: 0, esferaBalance: 0,
    latamPax: 0, smilesPax: 0, azulPax: 0, totalProfit: 0
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Painel Geral</CardTitle></CardHeader>
        <CardContent><p>Carregando dados...</p></CardContent>
      </Card>
    );
  }

  const profitLabel = selectedMonth === 'all' ? 'Lucro Total' : `Lucro (${(() => {
    const [year, monthNum] = selectedMonth.split('-');
    const date = new Date(parseInt(year), parseInt(monthNum) - 1);
    return format(date, "MMM/yy", { locale: ptBR });
  })()})`;

  const renderVerificationCell = (verified: boolean, balance: number, has: boolean = true) => (
    <TableCell className="text-right tabular-nums text-[15px] font-semibold">
      {has ? (
        <div className="flex items-center justify-end gap-1.5">
          <Tooltip>
            <TooltipTrigger>
              {verified ? <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success))]" /> : <AlertCircle className="h-3.5 w-3.5 text-amber-500" />}
            </TooltipTrigger>
            <TooltipContent>{verified ? 'Saldo verificado' : 'Saldo não verificado'}</TooltipContent>
          </Tooltip>
          {formatNumber(balance)}
        </div>
      ) : (
        <span className="text-muted-foreground">—</span>
      )}
    </TableCell>
  );

  const formatK = (n: number) => {
    if (n >= 1000) return `${Math.round(n / 1000)}k`;
    return String(Math.round(n));
  };

  const renderLatamCell = (user: UserSummary) => {
    if (!user.hasLatam) {
      return (
        <TableCell className="text-right tabular-nums text-[15px] font-semibold text-muted-foreground">
          —
        </TableCell>
      );
    }
    if (!user.latamActive) {
      return (
        <TableCell className="text-right tabular-nums text-[15px] font-semibold text-muted-foreground">
          0
        </TableCell>
      );
    }
    const used = user.latamMonthlyUsed;
    const limit = user.latamMonthlyLimit;
    const exceeded = used > limit;
    const reached = used >= limit && limit > 0;
    const remaining = Math.max(0, limit - used);
    const remainingPct = limit > 0 ? (remaining / limit) * 100 : 0;
    const usedPct = limit > 0 ? (used / limit) * 100 : 0;

    let barColor = 'bg-emerald-500';
    let textColor = 'text-emerald-500';
    if (reached) {
      barColor = 'bg-red-600';
      textColor = 'text-red-600 font-bold';
    } else if (usedPct >= 90) {
      barColor = 'bg-amber-500';
      textColor = 'text-amber-500';
    }

    return (
      <TableCell className="text-right tabular-nums text-[15px] font-semibold">
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center justify-end gap-1.5">
            <Tooltip>
              <TooltipTrigger>
                {user.latamVerificado ? <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success))]" /> : <AlertCircle className="h-3.5 w-3.5 text-amber-500" />}
              </TooltipTrigger>
              <TooltipContent>{user.latamVerificado ? 'Saldo verificado' : 'Saldo não verificado'}</TooltipContent>
            </Tooltip>
            {formatNumber(user.latamBalance)}
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="w-[70px] flex flex-col items-end gap-0.5 cursor-help">
                <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                  <div className={`h-full ${barColor} transition-all`} style={{ width: `${remainingPct}%` }} />
                </div>
                <div className={`text-[10px] ${textColor} flex items-center gap-1 whitespace-nowrap`}>
                  {reached && <AlertTriangle className="h-3 w-3" />}
                  {exceeded
                    ? 'LIMITE EXCEDIDO'
                    : reached
                      ? `ENVIO COMPLETO ${formatK(used)}/${formatK(limit)}`
                      : `falta ${formatK(remaining)} / ${formatK(limit)} (${Math.round(remainingPct)}%)`}
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent side="left" className="text-xs">
              <div className="space-y-0.5">
                <div>Bônus LATAM: <strong>{user.latamBonusPercent}%</strong></div>
                <div>Teto bônus: <strong>{formatNumber(user.latamBonusCap)}</strong></div>
                <div>Limite de envio sem bônus: <strong>{formatNumber(user.latamMonthlyLimit)}</strong></div>
                <div>Enviado no mês: <strong>{formatNumber(user.latamMonthlyUsed)}</strong></div>
                <div>Restante para envio com bônus: <strong>{formatNumber(remaining)}</strong></div>
              </div>
            </TooltipContent>
          </Tooltip>
        </div>
      </TableCell>
    );
  };

  const renderTableRows = (summaries: UserSummary[]) => (
    summaries.map((user, index) => (
      <TableRow
        key={user.userId}
        className="border-b border-[hsl(var(--border))] hover:bg-[hsl(var(--table-row-hover))] transition-colors"
      >
        <TableCell className="text-center text-muted-foreground font-medium py-3">{index + 1}</TableCell>
        <TableCell className="py-3">
          <button
            onClick={() => handleUserClick(user.userId)}
            className="text-[#e5e7eb] hover:text-[#3b82f6] cursor-pointer font-medium uppercase tracking-wide transition-colors"
          >
            {user.userName}
          </button>
        </TableCell>
        {renderLatamCell(user)}
        {renderVerificationCell(user.smilesVerificado, user.smilesBalance, user.hasSmiles)}
        {renderVerificationCell(user.azulVerificado, user.azulBalance, user.hasAzul)}
        {renderVerificationCell(user.liveloVerificado, user.liveloBalance, user.hasLivelo)}
        <TableCell className="text-right tabular-nums text-[15px] font-semibold">{user.latamPax}</TableCell>
        <TableCell className="text-right tabular-nums text-[15px] font-semibold">{user.smilesPax}</TableCell>
        <TableCell className={`text-right tabular-nums text-[15px] font-semibold ${user.totalProfit >= 0 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--danger))]'}`}>
          {formatCurrency(user.totalProfit)}
        </TableCell>
      </TableRow>
    ))
  );

  const renderTotalsRow = (totals: ReturnType<typeof calcTotals>, label: string) => (
    <TableRow className="bg-[hsl(var(--table-header))] border-t border-[hsl(var(--border))] font-semibold">
      <TableCell></TableCell>
      <TableCell className="text-muted-foreground uppercase text-xs tracking-wider">{label}</TableCell>
      <TableCell className="text-right tabular-nums text-[15px] font-semibold text-foreground">{formatNumber(totals.latamBalance)}</TableCell>
      <TableCell className="text-right tabular-nums text-[15px] font-semibold text-foreground">{formatNumber(totals.smilesBalance)}</TableCell>
      <TableCell className="text-right tabular-nums text-[15px] font-semibold text-foreground">{formatNumber(totals.azulBalance)}</TableCell>
      <TableCell className="text-right tabular-nums text-[15px] font-semibold text-foreground">{formatNumber(totals.liveloBalance)}</TableCell>
      <TableCell className="text-right tabular-nums text-[15px] font-semibold text-foreground">{totals.latamPax}</TableCell>
      <TableCell className="text-right tabular-nums text-[15px] font-semibold text-foreground">{totals.smilesPax}</TableCell>
      <TableCell className={`text-right tabular-nums text-[15px] font-semibold ${totals.totalProfit >= 0 ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--danger))]'}`}>
        {formatCurrency(totals.totalProfit)}
      </TableCell>
    </TableRow>
  );

  const tableHeader = (
    <TableHeader>
      <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))] border-b border-[hsl(var(--border))]">
        <TableHead className="w-12 text-center text-[#9ca3af] font-medium uppercase text-xs tracking-wider">#</TableHead>
        <TableHead className="text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Nome Usuário</TableHead>
        <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Latam</TableHead>
        <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Smiles</TableHead>
        <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Azul</TableHead>
        <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Livelo</TableHead>
        <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">PAX Latam</TableHead>
        <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">PAX Smiles</TableHead>
        <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">{profitLabel}</TableHead>
      </TableRow>
    </TableHeader>
  );

  return (
    <div className="space-y-4">
      {/* Filtros compactos */}
      <div className="flex justify-end items-center gap-2 flex-wrap">
        <div className="w-[200px]">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="h-9 bg-[hsl(var(--card))] border-[hsl(var(--border))] text-foreground">
              <SelectValue placeholder="Filtrar lucro por mês" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Acumulado (Todos)</SelectItem>
              {availableMonths.map(month => {
                const [year, monthNum] = month.split('-');
                const date = new Date(parseInt(year), parseInt(monthNum) - 1);
                const label = format(date, "MMMM/yyyy", { locale: ptBR });
                return (
                  <SelectItem key={month} value={month}>
                    {label.charAt(0).toUpperCase() + label.slice(1)}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
        <div className="w-[250px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Filtrar por nome..."
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
              className="h-9 pl-9 bg-[hsl(var(--card))] border-[hsl(var(--border))] text-foreground placeholder:text-muted-foreground"
            />
            {filterName && (
              <button onClick={() => setFilterName("")} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contas Ativas - ainda com milhas para enviar */}
      <Card className="w-full">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-green-600" />
            <CardTitle className="text-lg font-semibold">Contas Ativas — Com Milhas para Enviar</CardTitle>
            <Badge className="bg-green-100 text-green-800">{activeComEnvio.length}</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              {tableHeader}
              <TableBody>
                <TooltipProvider>
                  {activeComEnvio.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-4 text-muted-foreground">Nenhuma conta com milhas para enviar.</TableCell>
                    </TableRow>
                  ) : renderTableRows(activeComEnvio)}
                </TooltipProvider>
                {activeComEnvio.length > 0 && renderTotalsRow(calcTotals(activeComEnvio), 'TOTAIS COM ENVIO')}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Contas Ativas - envio completo */}
      <Card className="w-full">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <CardTitle className="text-lg font-semibold">Contas Ativas — Envio Completo</CardTitle>
            <Badge className="bg-green-100 text-green-800">{activeEnvioCompleto.length}</Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              {tableHeader}
              <TableBody>
                <TooltipProvider>
                  {activeEnvioCompleto.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-4 text-muted-foreground">Nenhuma conta com envio completo.</TableCell>
                    </TableRow>
                  ) : renderTableRows(activeEnvioCompleto)}
                </TooltipProvider>
                {activeEnvioCompleto.length > 0 && renderTotalsRow(calcTotals(activeEnvioCompleto), 'TOTAIS ENVIO COMPLETO')}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Contas Inativas */}
      {inactiveSummaries.length > 0 && (
        <Card className="w-full opacity-80">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <UserX className="h-5 w-5 text-red-500" />
              <CardTitle className="text-lg font-semibold">Contas Inativas</CardTitle>
              <Badge className="bg-red-100 text-red-800">{inactiveSummaries.length}</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                {tableHeader}
                <TableBody>
                  <TooltipProvider>
                    {renderTableRows(inactiveSummaries)}
                  </TooltipProvider>
                  {renderTotalsRow(calcTotals(inactiveSummaries), 'TOTAIS INATIVOS')}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
