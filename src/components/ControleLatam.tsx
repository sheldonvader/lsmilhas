import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { AlertTriangle, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

type Filter = "all" | "70" | "90" | "exceeded";

interface Row {
  userId: string;
  userName: string;
  bonusPercent: number;
  bonusCap: number;
  limit: number;
  used: number;
  remaining: number;
  pct: number;
  clubeStatus: "PAGO" | "A_VENCER" | "PENDENTE" | "VENCIDO" | "SEM_CLUBE";
  clubeDia: number | null;
}

export function ControleLatam() {
  const [users, setUsers] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [clubes, setClubes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { data: usersData, error: ue } = await supabase.from("users").select("*");
        if (ue) throw ue;
        const { data: clubesData, error: ce } = await supabase
          .from("clubes_milhas")
          .select("usuario_id,programa_milhas,status_pagamento_mes,dia_vencimento")
          .eq("programa_milhas", "LATAM PASS");
        if (ce) throw ce;

        let all: any[] = [];
        let from = 0;
        const size = 1000;
        while (true) {
          const { data, error } = await supabase
            .from("transactions")
            .select("id,user_id,account,transaction_type,transaction_date,quantity,source_destination,observation")
            .range(from, from + size - 1);
          if (error) throw error;
          if (!data || data.length === 0) break;
          all = all.concat(data);
          if (data.length < size) break;
          from += size;
        }
        setUsers(usersData || []);
        setTransactions(all);
        setClubes(clubesData || []);
      } catch (e) {
        console.error(e);
        toast({ title: "Erro", description: "Não foi possível carregar dados LATAM", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const rows: Row[] = useMemo(() => {
    const now = new Date();
    const ms = startOfMonth(now);
    const me = endOfMonth(now);
    const today = now.getDate();
    const clubeByUser = new Map<string, any>();
    clubes.forEach(c => clubeByUser.set(c.usuario_id, c));
    return users
      .filter(u => u.is_active !== false && u.latam_active !== false && u.has_latam === true)
      .map(u => {
        const bonusPercent = u.latam_bonus_percent ?? 35;
        const bonusCap = 30000;
        const limit = Math.floor(bonusCap / (bonusPercent / 100));
        const used = transactions.reduce((sum, t) => {
          if (t.user_id !== u.id) return sum;
          if (t.transaction_type !== "expense") return sum;
          if (!["livelo", "esfera", "c6", "uau"].includes(t.account)) return sum;
          const d = new Date(t.transaction_date + "T00:00:00");
          if (!isWithinInterval(d, { start: ms, end: me })) return sum;
          const fields = `${t.source_destination || ""} ${t.observation || ""}`.toLowerCase();
          if (!fields.includes("promo-mes-clube")) return sum;
          return sum + (t.quantity || 0);
        }, 0);
        const remaining = Math.max(0, limit - used);
        const pct = limit > 0 ? (used / limit) * 100 : 0;
        const clube = clubeByUser.get(u.id);
        let clubeStatus: Row["clubeStatus"] = "SEM_CLUBE";
        let clubeDia: number | null = null;
        if (clube) {
          clubeDia = clube.dia_vencimento ?? null;
          if (clube.status_pagamento_mes === "PAGO") clubeStatus = "PAGO";
          else if (clube.status_pagamento_mes === "VENCIDO") clubeStatus = "VENCIDO";
          else if ((clube.dia_vencimento ?? 0) >= today) clubeStatus = "A_VENCER";
          else clubeStatus = "VENCIDO";
        }
        return {
          userId: u.id,
          userName: u.nome_completo || "Sem nome",
          bonusPercent,
          bonusCap,
          limit,
          used,
          remaining,
          pct,
          clubeStatus,
          clubeDia,
        };
      });
  }, [users, transactions, clubes]);

  const filtered = useMemo(() => {
    return rows
      .filter(r => r.userName.toLowerCase().includes(search.toLowerCase()))
      .filter(r => {
        if (filter === "70") return r.pct >= 70;
        if (filter === "90") return r.pct >= 90;
        if (filter === "exceeded") return r.pct > 100;
        return true;
      })
      .sort((a, b) => b.pct - a.pct);
  }, [rows, filter, search]);

  const fmt = (n: number) => new Intl.NumberFormat("pt-BR").format(n);

  const stats = useMemo(() => ({
    total: rows.length,
    over70: rows.filter(r => r.pct >= 70 && r.pct <= 100).length,
    over90: rows.filter(r => r.pct >= 90 && r.pct <= 100).length,
    exceeded: rows.filter(r => r.pct > 100).length,
  }), [rows]);

  const barColor = (pct: number) => {
    if (pct >= 100) return "#E5484D";
    if (pct > 90) return "#FF8A00";
    if (pct >= 70) return "#F5B301";
    return "#1DBA74";
  };

  if (loading) {
    return <Card><CardContent className="p-6">Carregando dados LATAM...</CardContent></Card>;
  }

  const renderTable = (data: Row[]) => (
    <Table>
      <TableHeader>
        <TableRow className="bg-[hsl(var(--table-header))]">
          <TableHead className="w-12 text-center">#</TableHead>
          <TableHead>Usuário</TableHead>
          <TableHead className="text-right">Bônus</TableHead>
          <TableHead className="text-right">Limite envio</TableHead>
          <TableHead>Clube LATAM</TableHead>
          <TableHead className="w-[320px]">Uso mensal</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Nenhuma conta encontrada.</TableCell></TableRow>
        ) : data.map((r, i) => {
          const exceeded = r.pct > 100;
          const reached = r.pct >= 100;
          const color = barColor(r.pct);
          const clubeBadge = (() => {
            switch (r.clubeStatus) {
              case "PAGO":
                return <span className="text-sm text-foreground">Pago</span>;
              case "A_VENCER":
                return <span className="text-sm text-foreground">A vencer{r.clubeDia ? ` (dia ${r.clubeDia})` : ""}</span>;
              case "PENDENTE":
                return <span className="text-sm text-foreground">Pendente</span>;
              case "VENCIDO":
                return <span className="text-sm text-foreground">Vencido</span>;
              default:
                return <span className="text-sm text-muted-foreground">—</span>;
            }
          })();
          return (
            <TableRow key={r.userId}>
              <TableCell className="text-center text-muted-foreground">{i + 1}</TableCell>
              <TableCell className="font-medium uppercase">
                <button
                  onClick={() => navigate(`/user-milhas/${r.userId}`)}
                  className="text-left hover:text-primary hover:underline underline-offset-4 transition-colors cursor-pointer"
                >
                  {r.userName}
                </button>
              </TableCell>
              <TableCell className="text-right tabular-nums">{r.bonusPercent}%</TableCell>
              <TableCell className="text-right tabular-nums">{fmt(r.limit)}</TableCell>
              <TableCell>{clubeBadge}</TableCell>
              <TableCell>
                <div className="flex flex-col gap-2">
                  <div className="text-base font-medium tabular-nums text-foreground">{fmt(r.used)}</div>
                  <div className="w-[220px] h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: "#2A3142" }}>
                    <div className="h-full transition-all rounded-full" style={{ width: `${Math.min(100, r.pct)}%`, backgroundColor: color }} />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {reached ? "Limite atingido" : `${fmt(r.remaining)} restantes`}
                  </div>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );

  const available = filtered
    .filter(r => r.pct < 100)
    .sort((a, b) => (b.limit - b.used) - (a.limit - a.used));
  const reachedList = filtered
    .filter(r => r.pct >= 100)
    .sort((a, b) => (b.used - b.limit) - (a.used - a.limit));

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Contas LATAM ativas</p>
          <p className="text-2xl font-bold mt-1">{stats.total}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Acima de 70%</p>
          <p className="text-2xl font-bold mt-1 text-amber-400">{stats.over70}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Acima de 90%</p>
          <p className="text-2xl font-bold mt-1 text-amber-500">{stats.over90}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Excedidas</p>
          <p className="text-2xl font-bold mt-1 text-red-500">{stats.exceeded}</p>
        </CardContent></Card>
      </div>

      {/* Filtros */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-2 flex-wrap">
          <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>Todas</Button>
          <Button size="sm" variant={filter === "70" ? "default" : "outline"} onClick={() => setFilter("70")}>≥ 70%</Button>
          <Button size="sm" variant={filter === "90" ? "default" : "outline"} onClick={() => setFilter("90")}>≥ 90%</Button>
          <Button size="sm" variant={filter === "exceeded" ? "default" : "outline"} onClick={() => setFilter("exceeded")}>
            <AlertTriangle className="h-3.5 w-3.5 mr-1" /> Excedidas
          </Button>
        </div>
        <div className="relative w-[260px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar conta..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* Blocos separados por bônus */}
      <div className="space-y-8 pt-2">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Contas Disponíveis</CardTitle>
              <Badge variant="secondary">{available.length} contas</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">{renderTable(available)}</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Limites Atingidos</CardTitle>
              <Badge variant="secondary">{reachedList.length} contas</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">{renderTable(reachedList)}</CardContent>
        </Card>
      </div>
    </div>
  );
}