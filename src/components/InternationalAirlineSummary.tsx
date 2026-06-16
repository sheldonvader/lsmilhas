import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, Copy } from "lucide-react";
import { InternationalMiles, InternationalMilesEntry, InternationalMilesExit } from "@/types";

interface Props {
  airlineKey: string;
  airlineName: string;
  /** Transactions of THIS airline within the selected year */
  transactions: InternationalMiles[];
  /** Carry-over balance (qty) from previous years for THIS airline */
  carryOverBalance: number;
  /** Estimated value (R$) of the carry-over balance from previous years */
  carryOverValue?: number;
  selectedYear: number;
  onEdit: (t: InternationalMiles) => void;
  onDelete: (t: InternationalMiles) => void;
  onDuplicate?: (t: InternationalMiles) => void;
}

const formatCurrency = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);
const formatQty = (v: number) => new Intl.NumberFormat("pt-BR").format(Math.round(v || 0));
const formatDate = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("pt-BR");
const formatTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "-";

export function InternationalAirlineSummary({
  airlineKey,
  airlineName,
  transactions,
  carryOverBalance,
  carryOverValue = 0,
  selectedYear,
  onEdit,
  onDelete,
  onDuplicate,
}: Props) {
  const entries = transactions.filter(
    (t) => t.transaction_type === "entry"
  ) as InternationalMilesEntry[];
  const exits = transactions.filter(
    (t) => t.transaction_type === "exit"
  ) as InternationalMilesExit[];

  // ===== KPIs =====
  const kpis = useMemo(() => {
    const totalEntryValue = entries.reduce((s, t) => s + (t.cost_reais || 0), 0);
    const totalEntryWithBonus = entries.reduce(
      (s, t) => s + (t.quantity_acquired || 0) * (1 + (t.bonus_percentage || 0) / 100),
      0
    );
    const totalExitQty = exits.reduce((s, t) => s + (t.quantity_used || 0), 0);
    const saldoTotal = carryOverBalance + totalEntryWithBonus - totalExitQty;

    // CPM Anual = média ponderada incluindo saldo do ano anterior
    const totalQtyForCpm = totalEntryWithBonus + (carryOverBalance > 0 ? carryOverBalance : 0);
    const totalValForCpm = totalEntryValue + (carryOverBalance > 0 ? carryOverValue : 0);
    const cpmAnual = totalQtyForCpm > 0 ? (totalValForCpm / totalQtyForCpm) * 1000 : 0;

    // Lucro: vendas (sale_value - cost_value)
    const isVenda = (t: InternationalMilesExit) =>
      /venda/i.test(t.origin || "") || /venda/i.test((t as any).source_destination || "");

    // Lucro = receita da venda - custo recalculado pelo CPM Anual da conta
    // (mesma fórmula da tabela "Saídas Detalhadas")
    const custoPeloCpmAnual = (qty: number) => (cpmAnual * (qty || 0)) / 1000;

    const lucroAno = exits
      .filter(isVenda)
      .reduce(
        (s, t) => s + ((t.sale_value || 0) - custoPeloCpmAnual(t.quantity_used || 0)),
        0
      );

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYearIsSelected = now.getFullYear() === selectedYear;
    const lucroMes = currentYearIsSelected
      ? exits
          .filter(isVenda)
          .filter((t) => new Date(t.transaction_date + "T00:00:00").getMonth() === currentMonth)
          .reduce(
            (s, t) => s + ((t.sale_value || 0) - custoPeloCpmAnual(t.quantity_used || 0)),
            0
          )
      : 0;

    // Lucro pelo CPM Anual = mesmo cálculo (mantido como referência explícita)
    const lucroPeloCpmAnual = lucroAno;

    return { saldoTotal, cpmAnual, lucroAno, lucroMes, lucroPeloCpmAnual };
  }, [entries, exits, carryOverBalance, carryOverValue, selectedYear]);

  // ===== Unified timeline (entradas + saídas por data, com Saldo Pts) =====
  const unified = useMemo(() => {
    const sorted = [...transactions].sort((a, b) => {
      const c = a.transaction_date.localeCompare(b.transaction_date);
      if (c !== 0) return c;
      // entry first within same day
      if (a.transaction_type !== b.transaction_type)
        return a.transaction_type === "entry" ? -1 : 1;
      return (a.created_at || "").localeCompare(b.created_at || "");
    });

    // Running stock with weighted-avg cost (same logic as LATAM)
    let saldoQtd = carryOverBalance > 0 ? carryOverBalance : 0;
    let saldoValor = carryOverBalance > 0 ? carryOverValue : 0;

    const rows = sorted.map((t) => {
      if (t.transaction_type === "entry") {
        const e = t as InternationalMilesEntry;
        const withBonus = (e.quantity_acquired || 0) * (1 + (e.bonus_percentage || 0) / 100);
        const valor = e.cost_reais || 0;
        saldoQtd += withBonus;
        saldoValor += valor;
        const cpmMedio = saldoQtd > 0 ? (saldoValor / saldoQtd) * 1000 : 0;
        return {
          tx: t,
          tipo: "ENTRADA" as const,
          desc: e.source || "-",
          pontos: withBonus,
          base: e.bonus_percentage ? e.quantity_acquired : null,
          valor,
          cpm: e.individual_cpm || 0,
          saldo: saldoQtd,
          saldoValor,
          cpmMedio,
          cpmAtCost: 0,
        };
      } else {
        const x = t as InternationalMilesExit;
        const qtyUsed = x.quantity_used || 0;
        // Custo proporcional pela média ponderada
        const precoMedio = saldoQtd > 0 ? saldoValor / saldoQtd : 0;
        const cpmAtCost = precoMedio * 1000;
        const valorSaidaCusto = qtyUsed * precoMedio;
        saldoQtd -= qtyUsed;
        saldoValor -= valorSaidaCusto;
        if (saldoQtd < 0) saldoQtd = 0;
        if (saldoValor < 0) saldoValor = 0;
        const cpmMedio = saldoQtd > 0 ? (saldoValor / saldoQtd) * 1000 : 0;
        return {
          tx: t,
          tipo: "SAÍDA" as const,
          desc: x.origin || x.passenger || "-",
          pontos: -qtyUsed,
          base: null,
          valor: x.sale_value || 0,
          cpm: x.sale_cpm || 0,
          saldo: saldoQtd,
          saldoValor,
          cpmMedio,
          cpmAtCost,
        };
      }
    });

    // Opening balance pseudo-row (first ENTRADA chronologically)
    const opening =
      carryOverBalance > 0
        ? [
            {
              tx: { id: `opening-${airlineKey}-${selectedYear}`, transaction_date: `${selectedYear}-01-01`, created_at: null } as any,
              tipo: "ENTRADA" as const,
              desc: "Saldo Ano Anterior",
              pontos: carryOverBalance,
              base: null as number | null,
              valor: carryOverValue,
              cpm: carryOverBalance > 0 ? (carryOverValue / carryOverBalance) * 1000 : 0,
              saldo: carryOverBalance,
              saldoValor: carryOverValue,
              cpmMedio: carryOverBalance > 0 ? (carryOverValue / carryOverBalance) * 1000 : 0,
              cpmAtCost: 0,
              isOpening: true,
            },
          ]
        : [];

    // newest first for display; opening goes at the bottom (oldest)
    return [...rows.reverse(), ...opening];
  }, [transactions, carryOverBalance, carryOverValue, airlineKey, selectedYear]);

  // Map exit id -> CPM Atual no momento da saída (média ponderada do estoque antes da saída)
  const exitCpmAtualMap = useMemo(() => {
    const m = new Map<string, number>();
    unified.forEach((r) => {
      if (r.tipo === "SAÍDA" && !(r as any).isOpening) {
        m.set(r.tx.id, (r as any).cpmAtCost || 0);
      }
    });
    return m;
  }, [unified]);

  // CPM Atual = CPM médio da posição mais recente (mesma lógica LATAM)
  const cpmAtual = useMemo(() => {
    // unified está em ordem cronológica reversa (mais recente no topo)
    const latest = unified.find((r) => !(r as any).isOpening);
    return latest ? latest.cpmMedio : 0;
  }, [unified]);

  const totalEntradasQty = unified
    .filter((r) => r.tipo === "ENTRADA")
    .reduce((s, r) => s + r.pontos, 0);
  const totalEntradasVal = unified
    .filter((r) => r.tipo === "ENTRADA")
    .reduce((s, r) => s + r.valor, 0);
  const totalSaidasQty = unified
    .filter((r) => r.tipo === "SAÍDA")
    .reduce((s, r) => s + Math.abs(r.pontos), 0);
  const totalSaidasVal = unified
    .filter((r) => r.tipo === "SAÍDA")
    .reduce((s, r) => s + r.valor, 0);

  return (
    <div className="space-y-6">
      {/* ===== KPI Cards ===== */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground mb-1">Saldo Atual de Pontos</p>
            <p className="text-2xl font-bold text-foreground">{formatQty(kpis.saldoTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground mb-1">CPM Anual</p>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(kpis.cpmAnual)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground mb-1">CPM Atual</p>
            <p className="text-2xl font-bold" style={{ color: "#3b82f6" }}>
              {cpmAtual > 0 ? formatCurrency(cpmAtual) : "Sem dados"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground mb-1">Lucro Acumulado Ano</p>
            <p
              className="text-2xl font-bold"
              style={{ color: kpis.lucroAno < 0 ? "#ef4444" : "#22c55e" }}
            >
              {formatCurrency(kpis.lucroAno)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground mb-1">Lucro Acumulado Mês</p>
            <p
              className="text-2xl font-bold"
              style={{ color: kpis.lucroMes < 0 ? "#ef4444" : "#22c55e" }}
            >
              {formatCurrency(kpis.lucroMes)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground mb-1">Lucro pelo CPM Anual</p>
            <p
              className="text-2xl font-bold"
              style={{ color: kpis.lucroPeloCpmAnual < 0 ? "#ef4444" : "#22c55e" }}
            >
              {formatCurrency(kpis.lucroPeloCpmAnual)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ===== Unified Movimentações ===== */}
      <Card>
        <CardHeader>
          <CardTitle>Movimentações {airlineName}</CardTitle>
          <p className="text-sm text-muted-foreground">
            Movimentações: <strong>{unified.length}</strong>
            {"  "}Entradas: <strong>{formatQty(totalEntradasQty)} pts — {formatCurrency(totalEntradasVal)}</strong>
            {"  "}Saídas: <strong>{formatQty(totalSaidasQty)} pts — {formatCurrency(totalSaidasVal)}</strong>
          </p>
        </CardHeader>
        <CardContent padding="none">
          <Table>
            <TableHeader>
              <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))]">
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Data</TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Hora</TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Tipo</TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Origem/Destino</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Pontos</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Valor (R$)</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">CPM</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Saldo Pts</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Saldo Valor</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">CPM Médio</TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {unified.map((row) => {
                const isOpening = (row as any).isOpening;
                return (
                <TableRow key={row.tx.id} className={isOpening ? "bg-muted/40 italic" : ""}>
                  <TableCell className="text-foreground">{isOpening ? "—" : formatDate(row.tx.transaction_date)}</TableCell>
                  <TableCell className="text-foreground">{isOpening ? "—" : formatTime(row.tx.created_at)}</TableCell>
                  <TableCell>
                    {row.tipo === "ENTRADA" ? (
                      <Badge variant="outline" className="border-emerald-500 text-emerald-500">ENTRADA</Badge>
                    ) : (
                      <Badge variant="outline" className="border-pink-500 text-pink-500">SAÍDA</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-foreground">{row.desc}</TableCell>
                  <TableCell className="text-right text-foreground">
                    <div>{formatQty(row.pontos)}</div>
                    {row.base !== null && (
                      <div className="text-xs text-muted-foreground">Base: {formatQty(row.base)}</div>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-foreground">{formatCurrency(row.valor)}</TableCell>
                  <TableCell className="text-right text-foreground">{formatCurrency(row.cpm)}</TableCell>
                  <TableCell className="text-right text-foreground font-semibold">{formatQty(row.saldo)}</TableCell>
                  <TableCell className="text-right text-foreground">{formatCurrency(row.saldoValor)}</TableCell>
                  <TableCell className="text-right" style={{ color: "#3b82f6" }}>{formatCurrency(row.cpmMedio)}</TableCell>
                  <TableCell>
                    {!isOpening && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => onEdit(row.tx)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        {onDuplicate && (
                          <Button variant="ghost" size="sm" onClick={() => onDuplicate(row.tx)} title="Duplicar transação">
                            <Copy className="h-4 w-4 text-emerald-600" />
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => onDelete(row.tx)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
                );
              })}
              {unified.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-muted-foreground py-6">
                    Nenhuma movimentação no período.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ===== Saídas Detalhadas (CPM Atual) ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">
            Saídas Detalhadas (CPM Atual) - {airlineName}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Custo de cada saída calculado pelo CPM dos pontos no momento da venda
            (média ponderada do estoque). CPM Atual da conta: {formatCurrency(cpmAtual)}.
          </p>
        </CardHeader>
        <CardContent padding="none">
          <Table>
            <TableHeader>
              <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))]">
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Data</TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Hora</TableHead>
                <TableHead className="text-[hsl(var(--table-header-foreground))] font-bold">Destino</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Qtd Pontos</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">CPM Venda</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Valor</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">CPM Custo (Atual)</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Custo</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">TxEmb</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Lucro</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Passagem</TableHead>
                <TableHead className="text-right text-[hsl(var(--table-header-foreground))] font-bold">Pax</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(() => {
                let tQty = 0, tValor = 0, tCusto = 0, tTx = 0, tLucro = 0, tPass = 0, tPax = 0;
                const rows = exits.map((t) => {
                  const isVenda = /venda/i.test(t.origin || "");
                  const qty = t.quantity_used || 0;
                  const valor = t.sale_value || 0;
                  const cpmCustoAtual = exitCpmAtualMap.get(t.id) || 0;
                  const custo = (cpmCustoAtual * qty) / 1000;
                  const txemb = t.boarding_fee || 0;
                  const lucro = isVenda ? valor - custo : 0;
                  const passagem = valor + txemb;
                  const pax = parseInt(t.passenger as any) || 0;
                  tQty += qty; tValor += valor; tCusto += custo; tTx += txemb;
                  if (isVenda) tLucro += lucro;
                  tPass += passagem; tPax += pax;
                  return (
                    <TableRow key={t.id}>
                      <TableCell className="text-foreground">{formatDate(t.transaction_date)}</TableCell>
                      <TableCell className="text-foreground">{formatTime(t.created_at)}</TableCell>
                      <TableCell className="text-foreground">{t.origin}</TableCell>
                      <TableCell className="text-right text-foreground">{formatQty(qty)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(t.sale_cpm)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(valor)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(cpmCustoAtual)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(custo)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(txemb)}</TableCell>
                      <TableCell
                        className="text-right font-semibold"
                        style={{ color: isVenda ? (lucro < 0 ? "#ef4444" : "#22c55e") : "#6b7280" }}
                      >
                        {isVenda ? formatCurrency(lucro) : "-"}
                      </TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(passagem)}</TableCell>
                      <TableCell className="text-right text-foreground">{pax}</TableCell>
                    </TableRow>
                  );
                });
                const cpmCustoMedio = tQty > 0 ? (tCusto / tQty) * 1000 : 0;
                return (
                  <>
                    {rows}
                    {exits.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={12} className="text-center text-muted-foreground py-6">
                          Nenhuma saída registrada.
                        </TableCell>
                      </TableRow>
                    )}
                    {exits.length > 0 && (
                      <TableRow className="font-bold bg-muted/40">
                        <TableCell className="text-foreground">TOTAL</TableCell>
                        <TableCell />
                        <TableCell />
                        <TableCell className="text-right text-foreground">{formatQty(tQty)}</TableCell>
                        <TableCell />
                        <TableCell className="text-right text-foreground">{formatCurrency(tValor)}</TableCell>
                        <TableCell className="text-right text-foreground">{formatCurrency(cpmCustoMedio)}</TableCell>
                        <TableCell className="text-right text-foreground">{formatCurrency(tCusto)}</TableCell>
                        <TableCell className="text-right text-foreground">{formatCurrency(tTx)}</TableCell>
                        <TableCell
                          className="text-right"
                          style={{ color: tLucro < 0 ? "#ef4444" : "#22c55e" }}
                        >
                          {formatCurrency(tLucro)}
                        </TableCell>
                        <TableCell className="text-right text-foreground">{formatCurrency(tPass)}</TableCell>
                        <TableCell className="text-right text-foreground">{tPax}</TableCell>
                      </TableRow>
                    )}
                  </>
                );
              })()}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ===== Saídas Detalhadas (CPM Anual) ===== */}
      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">
            Saídas Detalhadas (CPM Anual) - {airlineName}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Mesma tabela de saídas, porém o CPM de Custo é substituído pelo CPM Anual da conta ({formatCurrency(kpis.cpmAnual)}).
          </p>
        </CardHeader>
        <CardContent padding="none">
          <Table>
            <TableHeader>
              <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))]">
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
              {(() => {
                let tQty = 0, tValor = 0, tCusto = 0, tTx = 0, tLucro = 0, tPass = 0, tPax = 0;
                const rows = exits.map((t) => {
                  const isVenda = /venda/i.test(t.origin || "");
                  const qty = t.quantity_used || 0;
                  const valor = t.sale_value || 0;
                  const custoAnual = (kpis.cpmAnual * qty) / 1000;
                  const txemb = t.boarding_fee || 0;
                  const lucro = isVenda ? valor - custoAnual : 0;
                  const passagem = valor + txemb;
                  const pax = parseInt(t.passenger as any) || 0;
                  tQty += qty; tValor += valor; tCusto += custoAnual; tTx += txemb;
                  if (isVenda) tLucro += lucro;
                  tPass += passagem; tPax += pax;
                  return (
                    <TableRow key={t.id}>
                      <TableCell className="text-foreground">{formatDate(t.transaction_date)}</TableCell>
                      <TableCell className="text-foreground">{formatTime(t.created_at)}</TableCell>
                      <TableCell className="text-foreground">{t.origin}</TableCell>
                      <TableCell className="text-right text-foreground">{formatQty(qty)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(t.sale_cpm)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(valor)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(kpis.cpmAnual)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(custoAnual)}</TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(txemb)}</TableCell>
                      <TableCell
                        className="text-right font-semibold"
                        style={{ color: isVenda ? (lucro < 0 ? "#ef4444" : "#22c55e") : "#6b7280" }}
                      >
                        {isVenda ? formatCurrency(lucro) : "-"}
                      </TableCell>
                      <TableCell className="text-right text-foreground">{formatCurrency(passagem)}</TableCell>
                      <TableCell className="text-right text-foreground">{pax}</TableCell>
                    </TableRow>
                  );
                });
                return (
                  <>
                    {rows}
                    {exits.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={12} className="text-center text-muted-foreground py-6">
                          Nenhuma saída registrada.
                        </TableCell>
                      </TableRow>
                    )}
                    {exits.length > 0 && (
                      <TableRow className="font-bold bg-muted/40">
                        <TableCell className="text-foreground">TOTAL</TableCell>
                        <TableCell />
                        <TableCell />
                        <TableCell className="text-right text-foreground">{formatQty(tQty)}</TableCell>
                        <TableCell />
                        <TableCell className="text-right text-foreground">{formatCurrency(tValor)}</TableCell>
                        <TableCell className="text-right text-foreground">{formatCurrency(kpis.cpmAnual)}</TableCell>
                        <TableCell className="text-right text-foreground">{formatCurrency(tCusto)}</TableCell>
                        <TableCell className="text-right text-foreground">{formatCurrency(tTx)}</TableCell>
                        <TableCell
                          className="text-right"
                          style={{ color: tLucro < 0 ? "#ef4444" : "#22c55e" }}
                        >
                          {formatCurrency(tLucro)}
                        </TableCell>
                        <TableCell className="text-right text-foreground">{formatCurrency(tPass)}</TableCell>
                        <TableCell className="text-right text-foreground">{tPax}</TableCell>
                      </TableRow>
                    )}
                  </>
                );
              })()}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}