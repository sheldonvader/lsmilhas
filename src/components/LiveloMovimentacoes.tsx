import { useMemo, useState } from "react";
import { Transaction } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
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

interface LiveloMovimentacoesProps {
  transactions: Transaction[];
  carryOver: CarryOver;
  selectedYear: number;
  filterDescription: string;
  filterStartDate: string | null;
  filterEndDate: string | null;
  filterTipo: string;
  selectedTransactions: string[];
  userId: string;
  account: string;
  onToggleTransaction: (id: string) => void;
  onToggleSelectAll: (ids: string[], allSelected: boolean) => void;
  onEditTransaction: (transaction: Transaction) => void;
  onDeleteTransaction: (transaction: Transaction) => void;
  onDuplicateTransaction?: (transaction: Transaction) => void;
  onCarryOverSaved: () => void;
}

interface MovimentacaoComSaldo {
  transaction: Transaction | null; // null for carry-over row
  isCarryOver: boolean;
  tipo: 'ENTRADA' | 'SAÍDA';
  data: string;
  descricao: string;
  quantidade: number;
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

export function LiveloMovimentacoes({
  transactions,
  carryOver,
  selectedYear,
  filterDescription,
  filterStartDate,
  filterEndDate,
  filterTipo,
  selectedTransactions,
  userId,
  account,
  onToggleTransaction,
  onToggleSelectAll,
  onEditTransaction,
  onDeleteTransaction,
  onDuplicateTransaction,
  onCarryOverSaved,
}: LiveloMovimentacoesProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [editingCarryOver, setEditingCarryOver] = useState(false);

  // Build chronological list with running balance
  const movimentacoes = useMemo(() => {
    // Get all transactions for the active account
    const liveloTxs = transactions
      .filter((t) => t.account === account)
      .sort((a, b) => {
        const dateA = a.transaction_date;
        const dateB = b.transaction_date;
        if (dateA !== dateB) return dateA.localeCompare(dateB);
        // Same date: income first, then expense
        if (a.transaction_type === "income" && b.transaction_type === "expense") return -1;
        if (a.transaction_type === "expense" && b.transaction_type === "income") return 1;
        // Same type: by created_at
        return (a.created_at || "").localeCompare(b.created_at || "");
      });

    const result: MovimentacaoComSaldo[] = [];

    // Start with carry-over balance
    let saldoQtd = carryOver.points > 0 ? carryOver.points : 0;
    let saldoValor = carryOver.points > 0 ? carryOver.value : 0;

    // Add carry-over row if exists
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

    // Process each transaction chronologically
    for (const tx of liveloTxs) {
      if (tx.transaction_type === "income") {
        // ENTRADA: add to balance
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
        // SAÍDA: use current weighted avg CPM
        const precoMedio = saldoQtd > 0 ? saldoValor / saldoQtd : 0;
        const valorSaida = tx.quantity * precoMedio;
        const cpmSaida = precoMedio * 1000;

        saldoQtd -= tx.quantity;
        saldoValor -= valorSaida;

        // Prevent floating point negative near zero
        if (saldoQtd < 0) saldoQtd = 0;
        if (saldoValor < 0) saldoValor = 0;

        const cpmMedio = saldoQtd > 0 ? (saldoValor / saldoQtd) * 1000 : 0;

        result.push({
          transaction: tx,
          isCarryOver: false,
          tipo: "SAÍDA",
          data: tx.transaction_date,
          descricao: tx.source_destination,
          quantidade: tx.quantity,
          valor: valorSaida,
          cpm: cpmSaida,
          saldoQtd,
          saldoValor,
          cpmMedio,
        });
      }
    }

    return result;
  }, [transactions, carryOver, selectedYear]);


  // Apply filters for display (but NOT for balance calculation)
  const filteredMovimentacoes = useMemo(() => {
    let result = movimentacoes;

    if (filterDescription) {
      // Hide carry-over when filtering by description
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

  // Display in reverse chronological order (most recent first)
  const displayMovimentacoes = useMemo(() => {
    return [...filteredMovimentacoes].reverse();
  }, [filteredMovimentacoes]);

  // Pagination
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

  // Filtered totals (excluding carry-over)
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

      {/* Filtered totals summary */}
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
                  Descrição
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  Quantidade
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  Valor (R$)
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  CPM
                </TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">
                  Saldo Qtd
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
