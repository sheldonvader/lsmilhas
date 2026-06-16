import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, RotateCcw, Save, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const PROGRAMAS = [
  "Latam",
  "Smiles",
  "Azul",
  "TAP",
  "Iberia",
  "Copa",
  "British",
  "Qatar",
  "Flying Blue",
  "All Accor",
];

// Programs that map to internal account types used in `transactions.account`
const ACCOUNT_MAP: Record<string, string> = {
  Latam: "latam",
  Smiles: "smiles",
  Azul: "azul",
};

const formatBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatNum = (v: number, decimals = 2) =>
  v.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

interface UserOption {
  id: string;
  nome_completo: string | null;
}

interface TxRow {
  transaction_date: string;
  created_at: string | null;
  transaction_type: string;
  quantity: number;
  amount: number;
  account: string;
}

interface AccountStats {
  cpmAtual: number;
  cpmAnual: number;
  cpmAtualValor: number;
  cpmAtualPontos: number;
  cpmAnualValor: number;
  cpmAnualPontos: number;
}

export const CpmCalculator = () => {
  const [programa, setPrograma] = useState("");
  const [pontosTotais, setPontosTotais] = useState("");
  const [pontosExistentes, setPontosExistentes] = useState("");
  const [valorPago, setValorPago] = useState("");
  const [bonus, setBonus] = useState("");
  const [userId, setUserId] = useState("");

  const [users, setUsers] = useState<UserOption[]>([]);
  const [accountStats, setAccountStats] = useState<AccountStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // Load users once
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("users")
        .select("id, nome_completo")
        .eq("is_active", true)
        .order("nome_completo", { ascending: true });
      setUsers((data || []) as UserOption[]);
    })();
  }, []);

  // Load account stats when user + program change
  const accountKey = ACCOUNT_MAP[programa];
  useEffect(() => {
    if (!userId || !accountKey) {
      setAccountStats(null);
      return;
    }
    (async () => {
      setLoadingStats(true);
      const { data } = await supabase
        .from("transactions")
        .select("transaction_date, created_at, transaction_type, quantity, amount, account")
        .eq("user_id", userId)
        .eq("account", accountKey);

      const txs = (data || []) as TxRow[];

      // Chronological replay for CPM Atual (cycle after last exit)
      const sorted = [...txs].sort((a, b) => {
        if (a.transaction_date !== b.transaction_date) return a.transaction_date.localeCompare(b.transaction_date);
        if (a.transaction_type === "income" && b.transaction_type === "expense") return -1;
        if (a.transaction_type === "expense" && b.transaction_type === "income") return 1;
        return (a.created_at || "").localeCompare(b.created_at || "");
      });

      let saldoQtd = 0;
      let saldoValor = 0;
      let lastExitIndex = -1;
      let saldoAfterLastExit = { qty: 0, value: 0 };

      for (let i = 0; i < sorted.length; i++) {
        const tx = sorted[i];
        if (tx.transaction_type === "income") {
          saldoQtd += Number(tx.quantity);
          saldoValor += Number(tx.amount);
        } else {
          const precoMedio = saldoQtd > 0 ? saldoValor / saldoQtd : 0;
          const valorSaida = Number(tx.quantity) * precoMedio;
          saldoQtd -= Number(tx.quantity);
          saldoValor -= valorSaida;
          if (saldoQtd < 0) saldoQtd = 0;
          if (saldoValor < 0) saldoValor = 0;
          lastExitIndex = i;
          saldoAfterLastExit = { qty: saldoQtd, value: saldoValor };
        }
      }

      let cpmAtualValor: number;
      let cpmAtualPontos: number;
      if (lastExitIndex === -1) {
        cpmAtualValor = saldoValor;
        cpmAtualPontos = saldoQtd;
      } else {
        let v = saldoAfterLastExit.value;
        let q = saldoAfterLastExit.qty;
        for (let i = lastExitIndex + 1; i < sorted.length; i++) {
          const tx = sorted[i];
          if (tx.transaction_type === "income") {
            v += Number(tx.amount);
            q += Number(tx.quantity);
          }
        }
        cpmAtualValor = v;
        cpmAtualPontos = q;
      }
      const cpmAtual = cpmAtualPontos > 0 ? (cpmAtualValor / cpmAtualPontos) * 1000 : 0;

      // CPM Anual (current year incomes only)
      const currentYear = new Date().getFullYear();
      const yearIncome = txs.filter(
        (t) =>
          t.transaction_type === "income" &&
          new Date(t.transaction_date).getFullYear() === currentYear,
      );
      const cpmAnualValor = yearIncome.reduce((s, t) => s + Number(t.amount), 0);
      const cpmAnualPontos = yearIncome.reduce((s, t) => s + Number(t.quantity), 0);
      const cpmAnual = cpmAnualPontos > 0 ? (cpmAnualValor / cpmAnualPontos) * 1000 : 0;

      setAccountStats({
        cpmAtual,
        cpmAnual,
        cpmAtualValor,
        cpmAtualPontos,
        cpmAnualValor,
        cpmAnualPontos,
      });
      setLoadingStats(false);
    })();
  }, [userId, accountKey]);

  const ptTotal = parseFloat(pontosTotais.replace(/\./g, "").replace(",", ".")) || 0;
  const ptExist = parseFloat(pontosExistentes.replace(/\./g, "").replace(",", ".")) || 0;
  const valor = parseFloat(valorPago.replace(/\./g, "").replace(",", ".")) || 0;
  const bonusPct = parseFloat(bonus.replace(",", ".")) || 0;

  const hasError = ptExist > ptTotal && ptTotal > 0;
  const pontosComprados = Math.max(0, ptTotal - ptExist);
  const cpmLivelo = pontosComprados > 0 ? valor / (pontosComprados * 0.001) : 0;
  const multiplicador = 1 + bonusPct / 100;
  const cpmCia = multiplicador > 0 ? cpmLivelo / multiplicador : 0;
  const pontosEntrada = pontosComprados * multiplicador;

  const hasResult = ptTotal > 0 && valor > 0 && !hasError;

  // Impact simulation
  const impact = useMemo(() => {
    if (!accountStats || !hasResult) return null;
    const novoValorAtual = accountStats.cpmAtualValor + valor;
    const novoPontosAtual = accountStats.cpmAtualPontos + pontosEntrada;
    const novoCpmAtual = novoPontosAtual > 0 ? (novoValorAtual / novoPontosAtual) * 1000 : 0;

    const novoValorAnual = accountStats.cpmAnualValor + valor;
    const novoPontosAnual = accountStats.cpmAnualPontos + pontosEntrada;
    const novoCpmAnual = novoPontosAnual > 0 ? (novoValorAnual / novoPontosAnual) * 1000 : 0;

    const diffAtual = novoCpmAtual - accountStats.cpmAtual;
    const diffAtualPct = accountStats.cpmAtual > 0 ? (diffAtual / accountStats.cpmAtual) * 100 : 0;
    const diffAnual = novoCpmAnual - accountStats.cpmAnual;
    const diffAnualPct = accountStats.cpmAnual > 0 ? (diffAnual / accountStats.cpmAnual) * 100 : 0;

    return { novoCpmAtual, novoCpmAnual, diffAtual, diffAtualPct, diffAnual, diffAnualPct };
  }, [accountStats, hasResult, valor, pontosEntrada]);

  const handleClear = () => {
    setPrograma("");
    setPontosTotais("");
    setPontosExistentes("");
    setValorPago("");
    setBonus("");
    setUserId("");
    setAccountStats(null);
  };

  const handleSave = () => {
    if (!hasResult) return;
    const simulation = {
      date: new Date().toISOString(),
      programa,
      pontosTotais: ptTotal,
      pontosExistentes: ptExist,
      pontosComprados,
      valorPago: valor,
      bonus: bonusPct,
      multiplicador,
      cpmLivelo,
      cpmCia,
      userId,
      impact,
    };
    const saved = JSON.parse(localStorage.getItem("cpm_simulations") || "[]");
    saved.unshift(simulation);
    localStorage.setItem("cpm_simulations", JSON.stringify(saved.slice(0, 50)));
    toast.success("Simulação salva com sucesso!");
  };

  const canSimulateAccount = !!accountKey;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          Calculadora de CPM
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>Programa destino</Label>
            <Select value={programa} onValueChange={setPrograma}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {PROGRAMAS.map((p) => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Pontos totais desejados</Label>
            <Input
              type="text"
              inputMode="numeric"
              placeholder="Ex: 12000"
              value={pontosTotais}
              onChange={(e) => setPontosTotais(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Pontos já disponíveis</Label>
            <Input
              type="text"
              inputMode="numeric"
              placeholder="Ex: 120"
              value={pontosExistentes}
              onChange={(e) => setPontosExistentes(e.target.value)}
            />
            {hasError && (
              <p className="text-xs text-[hsl(var(--danger))]">
                Pontos existentes não podem ser maiores que os totais.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Valor pago (R$)</Label>
            <Input
              type="text"
              inputMode="decimal"
              placeholder="Ex: 400,35"
              value={valorPago}
              onChange={(e) => setValorPago(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Bônus de transferência (%)</Label>
            <Input
              type="text"
              inputMode="decimal"
              placeholder="Ex: 35"
              value={bonus}
              onChange={(e) => setBonus(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Conta (opcional)</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione uma conta..." />
              </SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.nome_completo || "Sem nome"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Results */}
        {hasResult && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <ResultCard label="Pontos comprados" value={formatNum(pontosComprados, 0)} />
            <ResultCard label="CPM Livelo" value={formatBRL(cpmLivelo)} highlight />
            <ResultCard label="Bônus" value={`${formatNum(bonusPct)}%`} />
            <ResultCard label="Multiplicador" value={`×${formatNum(multiplicador)}`} />
            <ResultCard label={`CPM ${programa || "Cia"}`} value={formatBRL(cpmCia)} highlight />
          </div>
        )}

        {/* Impact on Account */}
        {hasResult && userId && (
          <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-primary" />
              Impacto na Conta
            </h3>
            {!canSimulateAccount ? (
              <p className="text-sm text-muted-foreground">
                Simulação de impacto disponível apenas para Latam, Smiles e Azul.
              </p>
            ) : loadingStats ? (
              <p className="text-sm text-muted-foreground">Carregando dados da conta...</p>
            ) : !accountStats || (accountStats.cpmAtual === 0 && accountStats.cpmAnual === 0) ? (
              <p className="text-sm text-muted-foreground">
                Dados insuficientes para simular CPM da conta.
              </p>
            ) : impact ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <ImpactCard
                  label="CPM atual da conta"
                  before={accountStats.cpmAtual}
                  after={impact.novoCpmAtual}
                  diff={impact.diffAtual}
                  diffPct={impact.diffAtualPct}
                />
                <ImpactCard
                  label="CPM anual da conta"
                  before={accountStats.cpmAnual}
                  after={impact.novoCpmAnual}
                  diff={impact.diffAnual}
                  diffPct={impact.diffAnualPct}
                />
              </div>
            ) : null}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={handleClear} className="gap-1.5">
            <RotateCcw className="h-4 w-4" /> Limpar
          </Button>
          <Button size="sm" onClick={handleSave} disabled={!hasResult} className="gap-1.5">
            <Save className="h-4 w-4" /> Salvar simulação
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const ResultCard = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
  <div className={`rounded-lg border p-4 text-center ${highlight ? "bg-primary/10 border-primary/30" : "bg-muted/30"}`}>
    <p className="text-xs text-muted-foreground mb-1.5">{label}</p>
    <p className={`font-bold ${highlight ? "text-primary text-xl" : "text-base"}`}>{value}</p>
  </div>
);

const ImpactCard = ({
  label,
  before,
  after,
  diff,
  diffPct,
}: {
  label: string;
  before: number;
  after: number;
  diff: number;
  diffPct: number;
}) => {
  const improved = diff < -0.001;
  const worsened = diff > 0.001;
  const color = improved
    ? "text-[hsl(var(--success))]"
    : worsened
      ? "text-[hsl(var(--danger))]"
      : "text-muted-foreground";
  const Icon = improved ? TrendingDown : worsened ? TrendingUp : Minus;
  const formatBRL = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div className="rounded-lg border bg-background p-4">
      <p className="text-xs text-muted-foreground mb-2">{label}</p>
      <div className="flex items-center gap-2 text-lg font-semibold">
        <span className="text-muted-foreground">{formatBRL(before)}</span>
        <span className="text-muted-foreground">→</span>
        <span className={color}>{formatBRL(after)}</span>
      </div>
      <div className={`mt-2 flex items-center gap-1.5 text-sm font-medium ${color}`}>
        <Icon className="h-4 w-4" />
        <span>
          {diff >= 0 ? "+" : ""}
          {formatBRL(diff)}
        </span>
        <span>
          ({diffPct >= 0 ? "+" : ""}
          {diffPct.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
        </span>
      </div>
    </div>
  );
};
