import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Button } from "./ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import {
  Users, UserX, Plane, TrendingUp, DollarSign, Wallet, Gauge,
  ArrowRight, History, AlertTriangle, ArrowDownCircle, ArrowUpCircle, Trophy,
} from "lucide-react";

interface TopAccount {
  name: string | null;
  latam: number;
  smiles: number;
  livelo: number;
  pax_latam: number;
  profit: number;
}

interface Movement {
  date: string;
  user_name: string;
  program: string;
  type: "income" | "expense";
  quantity: number;
  amount: number;
}

interface AlertItem {
  kind: string;
  message: string;
}

interface DashboardData {
  active_accounts: number;
  inactive_accounts: number;
  latam_balance: number;
  smiles_balance: number;
  azul_balance: number;
  livelo_balance: number;
  total_profit: number;
  month_profit: number;
  month_revenue: number;
  avg_cpm: number;
  top_accounts: TopAccount[];
  last_movements: Movement[];
  alerts: AlertItem[];
}

const PROGRAM_LABELS: Record<string, string> = {
  livelo: "Livelo", esfera: "Esfera", latam: "LATAM Pass", smiles: "Smiles",
  azul: "Azul TudoAzul", c6: "C6", uau: "Uau",
};
const formatProgram = (a: string) => PROGRAM_LABELS[a] || a.toUpperCase();

const fmtNum = (n: number) => new Intl.NumberFormat("pt-BR").format(Math.round(n || 0));
const fmtCur = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n || 0);
const fmtCpm = (n: number) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0);

interface GeneralPanelProps {
  onSelectUser?: (user: any) => void;
}

export function GeneralPanel({ onSelectUser }: GeneralPanelProps) {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        const { data: res, error } = await supabase.rpc("get_general_dashboard");
        if (error) throw error;
        setData(res as unknown as DashboardData);
      } catch (e) {
        console.error("Erro ao carregar painel geral:", e);
        toast({ title: "Erro", description: "Erro ao carregar o painel geral", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  if (isLoading || !data) {
    return (
      <Card>
        <CardHeader><CardTitle>Painel Geral</CardTitle></CardHeader>
        <CardContent><p className="text-muted-foreground">Carregando indicadores...</p></CardContent>
      </Card>
    );
  }

  const cards = [
    { label: "Contas Ativas", value: fmtNum(data.active_accounts), icon: Users, color: "text-emerald-500" },
    { label: "Contas Inativas", value: fmtNum(data.inactive_accounts), icon: UserX, color: "text-red-500" },
    { label: "Saldo LATAM Total", value: fmtNum(data.latam_balance), icon: Plane, color: "text-rose-500" },
    { label: "Saldo Smiles Total", value: fmtNum(data.smiles_balance), icon: Plane, color: "text-orange-500" },
    { label: "Saldo Azul Total", value: fmtNum(data.azul_balance), icon: Plane, color: "text-sky-500" },
    { label: "Saldo Livelo Total", value: fmtNum(data.livelo_balance), icon: Wallet, color: "text-pink-500" },
    { label: "Lucro Total", value: fmtCur(data.total_profit), icon: TrendingUp, color: "text-emerald-500" },
    { label: "Lucro do Mês", value: fmtCur(data.month_profit), icon: TrendingUp, color: "text-emerald-500" },
    { label: `Faturamento - ${new Date().toLocaleString('pt-BR', { month: 'long' })}`, value: fmtCur(data.month_revenue), icon: DollarSign, color: "text-blue-500" },
    { label: "CPM Médio Atual", value: fmtCpm(data.avg_cpm), icon: Gauge, color: "text-violet-500" },
  ];

  return (
    <div className="space-y-6">
      {/* SEÇÃO 1 - Cards executivos */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label} className="w-full">
              <CardContent className="p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{c.label}</span>
                  <Icon className={`h-4 w-4 ${c.color}`} />
                </div>
                <span className="text-2xl font-bold tabular-nums">{c.value}</span>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* SEÇÃO 2 - Top contas */}
      <Card className="w-full">
        <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            <CardTitle className="text-lg font-semibold">Top Contas — Maior Capacidade de Envio LATAM</CardTitle>
          </div>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/contas")}>
            Ver Todas as Contas <ArrowRight className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))] border-b border-[hsl(var(--border))]">
                  <TableHead className="w-12 text-center text-[#9ca3af] font-medium uppercase text-xs tracking-wider">#</TableHead>
                  <TableHead className="text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Nome</TableHead>
                  <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">LATAM Disponível</TableHead>
                  <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Smiles</TableHead>
                  <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Livelo</TableHead>
                  <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Pax LATAM</TableHead>
                  <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Lucro Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.top_accounts.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-4 text-muted-foreground">Nenhuma conta encontrada.</TableCell></TableRow>
                ) : data.top_accounts.map((u, i) => (
                  <TableRow key={i} className="border-b border-[hsl(var(--border))] hover:bg-[hsl(var(--table-row-hover))]">
                    <TableCell className="text-center text-muted-foreground font-medium">{i + 1}</TableCell>
                    <TableCell className="font-medium uppercase tracking-wide">{u.name || "—"}</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">{fmtNum(u.latam)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNum(u.smiles)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNum(u.livelo)}</TableCell>
                    <TableCell className="text-right tabular-nums">{u.pax_latam}</TableCell>
                    <TableCell className={`text-right tabular-nums font-semibold ${u.profit >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>{fmtCur(u.profit)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SEÇÃO 3 - Últimas movimentações */}
        <Card className="w-full lg:col-span-2">
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-blue-500" />
              <CardTitle className="text-lg font-semibold">Últimas Movimentações</CardTitle>
            </div>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/transacoes")}>
              Ver Histórico Completo <ArrowRight className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[hsl(var(--table-header))] hover:bg-[hsl(var(--table-header))] border-b border-[hsl(var(--border))]">
                    <TableHead className="text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Data</TableHead>
                    <TableHead className="text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Usuário</TableHead>
                    <TableHead className="text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Programa</TableHead>
                    <TableHead className="text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Tipo</TableHead>
                    <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Qtd</TableHead>
                    <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.last_movements.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-4 text-muted-foreground">Nenhuma movimentação.</TableCell></TableRow>
                  ) : data.last_movements.map((m, i) => (
                    <TableRow key={i} className="border-b border-[hsl(var(--border))] hover:bg-[hsl(var(--table-row-hover))]">
                      <TableCell className="whitespace-nowrap">{format(new Date(m.date + "T00:00:00"), "dd/MM/yyyy")}</TableCell>
                      <TableCell className="font-medium uppercase tracking-wide">{m.user_name}</TableCell>
                      <TableCell>{formatProgram(m.program)}</TableCell>
                      <TableCell>
                        {m.type === "income" ? (
                          <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold"><ArrowDownCircle className="h-3.5 w-3.5" /> Entrada</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-500 font-semibold"><ArrowUpCircle className="h-3.5 w-3.5" /> Saída</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{fmtNum(m.quantity)}</TableCell>
                      <TableCell className="text-right tabular-nums">{m.amount ? fmtCur(m.amount) : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* SEÇÃO 4 - Alertas operacionais */}
        <Card className="w-full">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <CardTitle className="text-lg font-semibold">Alertas Operacionais</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.alerts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum alerta no momento.</p>
            ) : data.alerts.map((a, i) => (
              <div key={i} className="flex items-start gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-3">
                <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                <span className="text-sm">{a.message}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
