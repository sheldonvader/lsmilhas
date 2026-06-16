import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Transaction } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, ChevronLeft, ChevronRight, Copy } from "lucide-react";
import { CarryOverEditor } from "./CarryOverEditor";

interface CarryOver {
  points: number;
  value: number;
  isManual?: boolean;
}

interface MilhasMovimentacoesProps {
  transactions: Transaction[];
  allTransactions?: Transaction[];
  account: string;
  carryOver: CarryOver;
  selectedYear: number;
  filterDescription: string;
  filterStartDate: string | null;
  filterEndDate: string | null;
  filterTipo: string;
  selectedTransactions: string[];
  userId: string;
  latamBonusPercent?: number;
  onToggleTransaction: (id: string) => void;
  onToggleSelectAll: (ids: string[], allSelected: boolean) => void;
  onEditTransaction: (transaction: Transaction) => void;
  onDeleteTransaction: (transaction: Transaction) => void;
  onDuplicateTransaction?: (transaction: Transaction) => void;
  onCarryOverSaved: () => void;
}

interface MovimentacaoComSaldo {
  transaction: Transaction | null;
  isCarryOver: boolean;
  tipo: 'ENTRADA' | 'SAÍDA';
  data: string;
  descricao: string;
  quantidade: number; // For entries: quantity with bonus. For exits: base_quantity or quantity
  valor: number;
  cpm: number;
  saldoQtd: number;
  saldoValor: number;
  cpmMedio: number;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

const formatDate = (dateString: string) => {
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("pt-BR");
};

const formatTime = (createdAt: string | null | undefined) => {
  if (!createdAt) return "-";
  const date = new Date(createdAt);
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
};

const formatNumber = (v: number) => new Intl.NumberFormat("pt-BR").format(v);

const ITEMS_PER_PAGE = 15;

export function MilhasMovimentacoes({
  transactions,
  allTransactions,
  account,
  carryOver,
  selectedYear,
  filterDescription,
  filterStartDate,
  filterEndDate,
  filterTipo,
  selectedTransactions,
  userId,
  latamBonusPercent,
  onToggleTransaction,
  onToggleSelectAll,
  onEditTransaction,
  onDeleteTransaction,
  onDuplicateTransaction,
  onCarryOverSaved,
}: MilhasMovimentacoesProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [editingCarryOver, setEditingCarryOver] = useState(false);

  const movimentacoes = useMemo(() => {
    const accountTxs = transactions
      .filter((t) => t.account === account)
      .sort((a, b) => {
        const dateA = a.transaction_date;
        const dateB = b.transaction_date;
        if (dateA !== dateB) return dateA.localeCompare(dateB);
        // Same date: income first, then expense
        if (a.transaction_type === "income" && b.transaction_type === "expense") return -1;
        if (a.transaction_type === "expense" && b.transaction_type === "income") return 1;
        return (a.created_at || "").localeCompare(b.created_at || "");
      });

    const result: MovimentacaoComSaldo[] = [];

    let saldoQtd = carryOver.points > 0 ? carryOver.points : 0;
    let saldoValor = carryOver.points > 0 ? carryOver.value : 0;

    if (carryOver.points > 0) {
      const cpmMedio = saldoQtd > 0 ? (saldoValor / saldoQtd) * 1000 : 0;
      result.push({
        transaction: null,
        isCarryOver: true,
        tipo: "ENTRADA",
        data: `${selectedYear}-01-01`,
        descricao: "Saldo Ano Anterior",
        quantidade: carryOver.points,
        valor: carryOver.value,
        cpm: cpmMedio,
        saldoQtd,
        saldoValor,
        cpmMedio,
      });
    }

    for (const tx of accountTxs) {
      if (tx.transaction_type === "income") {
        // ENTRADA: quantity already includes bonus for latam/smiles/azul
        saldoQtd += tx.quantity;
        saldoValor += tx.amount;
        const cpmTx = tx.quantity > 0 ? (tx.amount / tx.quantity) * 1000 : 0;
        const cpmMedio = saldoQtd > 0 ? (saldoValor / saldoQtd) * 1000 : 0;

        result.push({
          transaction: tx,
          isCarryOver: false,
          tipo: "ENTRADA",
          data: tx.transaction_date,
          descricao: tx.source_destination,
          quantidade: tx.quantity,
          valor: tx.amount,
          cpm: cpmTx,
          saldoQtd,
          saldoValor,
          cpmMedio,
        });
      } else {
        // SAÍDA: use base_quantity (actual points spent) or quantity
        const qtyUsed = tx.base_quantity || tx.quantity;
        const precoMedio = saldoQtd > 0 ? saldoValor / saldoQtd : 0;
        const valorSaida = qtyUsed * precoMedio;
        const cpmSaida = precoMedio * 1000;

        saldoQtd -= qtyUsed;
        saldoValor -= valorSaida;

        if (saldoQtd < 0) saldoQtd = 0;
        if (saldoValor < 0) saldoValor = 0;

        const cpmMedio = saldoQtd > 0 ? (saldoValor / saldoQtd) * 1000 : 0;

        result.push({
          transaction: tx,
          isCarryOver: false,
          tipo: "SAÍDA",
          data: tx.transaction_date,
          descricao: tx.source_destination,
          quantidade: qtyUsed,
          valor: valorSaida,
          cpm: cpmSaida,
          saldoQtd,
          saldoValor,
          cpmMedio,
        });
      }
    }

    return result;
  }, [transactions, account, carryOver, selectedYear]);

  const currentBalance = useMemo(() => {
    if (movimentacoes.length === 0) return { qty: 0, value: 0, cpm: 0 };
    const last = movimentacoes[movimentacoes.length - 1];
    return { qty: last.saldoQtd, value: last.saldoValor, cpm: last.cpmMedio };
  }, [movimentacoes]);

  // CPM Anual = weighted average of ALL entries (carryover + year entries)
  const cpmAnual = useMemo(() => {
    const allEntries = movimentacoes.filter(m => m.tipo === 'ENTRADA');
    const totalQty = allEntries.reduce((s, m) => s + m.quantidade, 0);
    const totalVal = allEntries.reduce((s, m) => s + m.valor, 0);
    return totalQty > 0 ? (totalVal / totalQty) * 1000 : 0;
  }, [movimentacoes]);

  // Lucro from expense transactions
  const lucroStats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const expenseTxs = transactions.filter(t => t.account === account && t.transaction_type === 'expense');

    let lucroAno = 0;
    let lucroMes = 0;
    let lucroPeloCpmAnual = 0;
    let cpmVendaSomaPonderada = 0;
    let cpmVendaPesos = 0;

    const debugRows: any[] = [];

    for (const tx of expenseTxs) {
      const txDate = new Date(tx.transaction_date + 'T00:00:00');
      const qty = tx.base_quantity || tx.quantity;
      const valor = tx.cpm * qty * 0.001;
      const custo = (tx.cpm_custo || tx.cpm) * qty * 0.001;
      const lucro = valor - custo;
      lucroAno += lucro;
      if (txDate.getMonth() === currentMonth) {
        lucroMes += lucro;
      }

      // Lucro pelo CPM Anual: somente linhas com Destino = "venda"
      const isVenda = (tx.source_destination || '').trim().toLowerCase() === 'venda';
      const custoAnual = cpmAnual * qty * 0.001;
      const lucroAnualLinha = isVenda ? valor - custoAnual : 0;
      lucroPeloCpmAnual += lucroAnualLinha;

      debugRows.push({
        data: tx.transaction_date,
        destino: tx.source_destination,
        qty,
        cpm_venda: tx.cpm,
        cpm_anual: Number(cpmAnual.toFixed(4)),
        valor: Number(valor.toFixed(2)),
        custo_anual: Number(custoAnual.toFixed(2)),
        lucro_linha: Number(lucroAnualLinha.toFixed(2)),
      });

      // Média ponderada do CPM de venda do ano corrente
      if (txDate.getFullYear() === currentYear && qty > 0) {
        cpmVendaSomaPonderada += tx.cpm * qty;
        cpmVendaPesos += qty;
      }
    }

    console.log(`[Lucro pelo CPM Anual] Conta=${account} | CPM Anual=${cpmAnual.toFixed(4)} | Total=${lucroPeloCpmAnual.toFixed(2)}`);
    console.table(debugRows);

    const cpmMedioVendaAno = cpmVendaPesos > 0 ? cpmVendaSomaPonderada / cpmVendaPesos : 0;
    const previsaoReceita = currentBalance.qty > 0 ? currentBalance.qty * 0.001 * cpmMedioVendaAno : 0;

    return { lucroAno, lucroMes, lucroPeloCpmAnual, previsaoReceita };
  }, [transactions, account, cpmAnual, currentBalance.qty]);

  // CPF Disponíveis - LATAM (24 CPFs, libera após 1 ano + 1 dia da emissão)
  // SMILES (25 CPFs, zera no ano civil)
  const cpfDisponiveis = useMemo(() => {
    if (account !== 'latam' && account !== 'smiles') return null;
    // Para LATAM precisamos olhar TODAS as emissões (incluindo anos anteriores
    // ainda dentro da janela de 1 ano + 1 dia), não apenas o ano selecionado.
    const sourceTxs = allTransactions ?? transactions;
    const expenseTxs = sourceTxs.filter(t => t.account === account && t.transaction_type === 'expense');
    const now = new Date();

    if (account === 'latam') {
      const limite = 24;
      let emUso = 0;
      for (const tx of expenseTxs) {
        const txDate = new Date(tx.transaction_date + 'T00:00:00');
        // CPF volta a ficar disponível 1 dia após completar 1 ano da emissão
        const liberacao = new Date(txDate);
        liberacao.setFullYear(liberacao.getFullYear() + 1);
        liberacao.setDate(liberacao.getDate() + 1);
        if (liberacao > now) {
          emUso += tx.pax || 0;
        }
      }
      return { disponivel: Math.max(0, limite - emUso), limite };
    } else {
      // smiles - ano civil
      const limite = 25;
      const currentYear = now.getFullYear();
      let emUso = 0;
      for (const tx of expenseTxs) {
        const txDate = new Date(tx.transaction_date + 'T00:00:00');
        if (txDate.getFullYear() === currentYear) {
          emUso += tx.pax || 0;
        }
      }
      return { disponivel: Math.max(0, limite - emUso), limite };
    }
  }, [transactions, allTransactions, account]);

  // Controle de envio LATAM (promo-mes-clube no mês atual)
  const latamControl = useMemo(() => {
    if (account !== 'latam') return null;
    const bonusPercent = latamBonusPercent ?? 35;
    const bonusCap = 30000;
    const limit = Math.floor(bonusCap / (bonusPercent / 100));
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    // Conta as ENTRADAS na própria LATAM marcadas como promo-mes-clube,
    // usando a quantidade base (sem bônus). Isso reflete exatamente as
    // movimentações exibidas na tabela e não depende do texto da saída de origem.
    const used = transactions.reduce((sum, t) => {
      if (t.account !== 'latam') return sum;
      if (t.transaction_type !== 'income') return sum;
      const d = new Date(t.transaction_date + 'T00:00:00');
      if (d.getFullYear() !== y || d.getMonth() !== m) return sum;
      const fields = `${t.source_destination || ''} ${t.observation || ''}`.toLowerCase();
      if (!fields.includes('promo-mes-clube')) return sum;
      // base_quantity = pontos base enviados (sem bônus)
      const base = t.base_quantity || t.quantity || 0;
      return sum + base;
    }, 0);
    const remaining = Math.max(0, limit - used);
    const pct = limit > 0 ? (used / limit) * 100 : 0;
    return { bonusPercent, limit, used, remaining, pct, exceeded: used > limit, reached: used >= limit && limit > 0 };
  }, [account, latamBonusPercent, transactions]);

  const filteredMovimentacoes = useMemo(() => {
    let result = movimentacoes;

    if (filterDescription) {
      result = result.filter(
        (m) =>
          !m.isCarryOver &&
          m.descricao.toLowerCase().includes(filterDescription.toLowerCase())
      );
    }

    if (filterTipo && filterTipo !== "TODOS") {
      result = result.filter((m) => !m.isCarryOver && m.tipo === filterTipo);
    }

    if (filterStartDate) {
      result = result.filter((m) => m.data >= filterStartDate);
    }
    if (filterEndDate) {
      result = result.filter((m) => m.data <= filterEndDate);
    }

    return result;
  }, [movimentacoes, filterDescription, filterTipo, filterStartDate, filterEndDate]);

  const displayMovimentacoes = useMemo(() => {
    return [...filteredMovimentacoes].reverse();
  }, [filteredMovimentacoes]);

  const totalPages = Math.ceil(displayMovimentacoes.length / ITEMS_PER_PAGE);
  const paginatedItems = displayMovimentacoes.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const allFilteredIds = filteredMovimentacoes
    .filter((m) => m.transaction !== null)
    .map((m) => m.transaction!.id);
  const allSelected =
    allFilteredIds.length > 0 &&
    allFilteredIds.every((id) => selectedTransactions.includes(id));

  const filteredTotals = useMemo(() => {
    const realItems = filteredMovimentacoes.filter((m) => !m.isCarryOver);
    const entradas = realItems.filter((m) => m.tipo === "ENTRADA");
    const saidas = realItems.filter((m) => m.tipo === "SAÍDA");
    return {
      totalEntradas: entradas.reduce((s, m) => s + m.quantidade, 0),
      totalEntradasValor: entradas.reduce((s, m) => s + m.valor, 0),
      totalSaidas: saidas.reduce((s, m) => s + m.quantidade, 0),
      totalSaidasValor: saidas.reduce((s, m) => s + m.valor, 0),
      total: realItems.length,
    };
  }, [filteredMovimentacoes]);

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Saldo Atual de Pontos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{formatNumber(currentBalance.qty)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">CPM Anual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{formatCurrency(cpmAnual)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">CPM Atual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-[hsl(var(--primary))]">
              {formatCurrency(currentBalance.cpm)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lucro Acumulado Ano
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-xl font-bold ${lucroStats.lucroAno >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCurrency(lucroStats.lucroAno)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lucro Acumulado Mês
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-xl font-bold ${lucroStats.lucroMes >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCurrency(lucroStats.lucroMes)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lucro pelo CPM Anual
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-xl font-bold ${lucroStats.lucroPeloCpmAnual >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCurrency(lucroStats.lucroPeloCpmAnual)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Previsão de Receita
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{formatCurrency(lucroStats.previsaoReceita)}</div>
          </CardContent>
        </Card>
        {cpfDisponiveis && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                CPF Disponíveis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-bold">
                {cpfDisponiveis.disponivel}
                <span className="text-sm font-normal text-muted-foreground"> / {cpfDisponiveis.limite}</span>
              </div>
            </CardContent>
          </Card>
        )}
        {latamControl && (
          <Card className="col-span-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Resumo LATAM (mês)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Bônus LATAM:</span><span className="font-semibold">{latamControl.bonusPercent}%</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Teto bônus:</span><span className="font-semibold">{formatNumber(30000)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Limite de envio sem bônus:</span><span className="font-semibold">{formatNumber(latamControl.limit)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Enviado no mês:</span><span className="font-semibold">{formatNumber(latamControl.used)}</span></div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Restante para envio com bônus:</span>
                  <span className={`font-semibold ${latamControl.exceeded ? 'text-red-600' : latamControl.reached ? 'text-red-600' : 'text-foreground'}`}>
                    {latamControl.exceeded ? `LIMITE EXCEDIDO` : formatNumber(latamControl.remaining)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Filtered totals */}
      {filteredMovimentacoes.length > 0 && (
        <div className="flex flex-wrap gap-6 px-2 text-sm">
          <span className="text-muted-foreground">
            Movimentações: <strong>{filteredTotals.total}</strong>
          </span>
          <span className="text-muted-foreground">
            Entradas: <strong>{formatNumber(filteredTotals.totalEntradas)}</strong> pts —{" "}
            <strong>{formatCurrency(filteredTotals.totalEntradasValor)}</strong>
          </span>
          <span className="text-muted-foreground">
            Saídas: <strong>{formatNumber(filteredTotals.totalSaidas)}</strong> pts —{" "}
            <strong>{formatCurrency(filteredTotals.totalSaidasValor)}</strong>
          </span>
        </div>
      )}

      {/* Unified Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))]">
                <TableHead className="w-10 text-[hsl(var(--table-header-foreground))] font-bold">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={() =>
                      onToggleSelectAll(allFilteredIds, allSelected)
                    }
                  />
                </TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">
                  Data
                </TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">
                  Hora
                </TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">
                  Tipo
                </TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">
                  Origem/Destino
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  Pontos
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  Valor (R$)
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  CPM
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  Saldo Pts
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  Saldo Valor
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  CPM Médio
                </TableHead>
                <TableHead className="w-20 text-[hsl(var(--table-header-foreground))] font-bold">
                  Ações
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedItems.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={12}
                    className="text-center py-8 text-muted-foreground"
                  >
                    Nenhuma movimentação encontrada
                  </TableCell>
                </TableRow>
              ) : (
                paginatedItems.map((m, idx) => {
                  const isCarryOver = m.isCarryOver;
                  const rowClass = isCarryOver
                    ? "dark:bg-blue-950/30"
                    : "";

                  return (
                    <TableRow
                      key={isCarryOver ? `carry-${idx}` : m.transaction!.id}
                      className={rowClass}
                    >
                      <TableCell>
                        {!isCarryOver && (
                          <Checkbox
                            checked={selectedTransactions.includes(
                              m.transaction!.id
                            )}
                            onCheckedChange={() =>
                              onToggleTransaction(m.transaction!.id)
                            }
                          />
                        )}
                      </TableCell>
                      <TableCell
                        className={
                          isCarryOver
                            ? "text-blue-600 font-medium"
                            : "text-foreground"
                        }
                      >
                        {formatDate(m.data)}
                      </TableCell>
                      <TableCell className="text-foreground">
                        {isCarryOver ? "-" : formatTime(m.transaction?.created_at)}
                      </TableCell>
                      <TableCell>
                        {m.tipo === "ENTRADA" ? (
                          <Badge
                            variant="outline"
                            className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                          >
                            ENTRADA
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 border-rose-200 dark:border-rose-800"
                          >
                            SAÍDA
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell
                        className={
                          isCarryOver
                            ? "text-blue-600 font-medium"
                            : "text-foreground"
                        }
                      >
                        {m.descricao}
                      </TableCell>
                      <TableCell
                        className={`text-right ${
                          isCarryOver
                            ? "text-blue-600 font-medium"
                            : "text-foreground"
                        }`}
                      >
                        {m.tipo === "SAÍDA" && !isCarryOver ? "-" : ""}
                        {formatNumber(m.quantidade)}
                        {!isCarryOver &&
                          m.tipo === "ENTRADA" &&
                          m.transaction?.base_quantity != null &&
                          m.transaction.base_quantity !== m.transaction.quantity && (
                            <div className="text-xs text-muted-foreground">
                              Base: {formatNumber(m.transaction.base_quantity)}
                            </div>
                          )}
                      </TableCell>
                      <TableCell
                        className={`text-right ${
                          isCarryOver
                            ? "text-blue-600 font-medium"
                            : "text-foreground"
                        }`}
                      >
                        {formatCurrency(m.valor)}
                      </TableCell>
                      <TableCell
                        className={`text-right ${
                          isCarryOver
                            ? "text-blue-600 font-medium"
                            : "text-foreground"
                        }`}
                      >
                        {formatCurrency(m.cpm)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-foreground">
                        {formatNumber(m.saldoQtd)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-foreground">
                        {formatCurrency(m.saldoValor)}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-[hsl(var(--primary))]">
                        {formatCurrency(m.cpmMedio)}
                      </TableCell>
                      <TableCell>
                        {isCarryOver ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingCarryOver(true)}
                            title="Editar saldo inicial"
                          >
                            <Edit className="h-4 w-4 text-blue-600" />
                          </Button>
                        ) : (
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onEditTransaction(m.transaction!)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {onDuplicateTransaction && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onDuplicateTransaction(m.transaction!)}
                                title="Duplicar transação"
                              >
                                <Copy className="h-4 w-4 text-emerald-600" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onDeleteTransaction(m.transaction!)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 py-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={currentPage === p ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(p)}
                  className="min-w-[32px]"
                >
                  {p}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Carry-Over Editor Dialog */}
      <CarryOverEditor
        open={editingCarryOver}
        onOpenChange={setEditingCarryOver}
        userId={userId}
        account={account}
        year={selectedYear}
        currentQty={carryOver.points}
        currentValue={carryOver.value}
        isManual={carryOver.isManual || false}
        onSaved={onCarryOverSaved}
      />
    </div>
  );
}
