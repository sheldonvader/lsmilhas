import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Button } from "./ui/button";
import { History, Search, X, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Link } from "react-router-dom";

interface UnifiedTx {
  id: string;
  source: "transactions" | "international_miles";
  date: string;
  userId: string | null;
  userName: string;
  program: string;
  type: "income" | "expense";
  quantity: number;
  amount: number;
  boardingFee: number;
  profit: number | null;
  sellerName: string | null;
  description: string;
}

const PROGRAM_LABELS: Record<string, string> = {
  livelo: "Livelo",
  esfera: "Esfera",
  latam: "LATAM Pass",
  smiles: "Smiles",
  azul: "Azul TudoAzul",
  c6: "C6",
  uau: "Uau",
};

function formatProgram(account: string) {
  return PROGRAM_LABELS[account] || account.toUpperCase();
}

const fmtNum = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const fmtCur = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);

export function LatestTransactions() {
  const [allTx, setAllTx] = useState<UnifiedTx[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchName, setSearchName] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [programFilter, setProgramFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      setIsLoading(true);

      const [usersRes, sellersRes, intlRes] = await Promise.all([
        supabase.from("users").select("id, nome_completo"),
        supabase.from("sellers").select("id, name"),
        supabase.from("international_miles").select("*"),
      ]);

      if (usersRes.error) throw usersRes.error;
      if (sellersRes.error) throw sellersRes.error;
      if (intlRes.error) throw intlRes.error;

      const usersMap = new Map<string, string>(
        (usersRes.data || []).map((u: any) => [u.id, u.nome_completo || "Sem nome"])
      );
      const sellersMap = new Map<string, string>(
        (sellersRes.data || []).map((s: any) => [s.id, s.name])
      );

      // Paginate transactions
      let txData: any[] = [];
      let from = 0;
      const pageSize = 1000;
      let hasMore = true;
      while (hasMore) {
        const { data, error } = await supabase
          .from("transactions")
          .select("*")
          .range(from, from + pageSize - 1);
        if (error) throw error;
        if (data && data.length > 0) {
          txData = [...txData, ...data];
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const unified: UnifiedTx[] = [];

      txData.forEach((t: any) => {
        const isExpense = t.transaction_type === "expense";
        let profit: number | null = null;
        if (isExpense && ["latam", "smiles", "azul"].includes(t.account)) {
          const cost = (t.quantity * (t.cpm_custo || 0)) / 1000;
          profit = (t.amount || 0) - cost;
        }
        const descParts = [t.observation, t.source_destination, t.passenger]
          .map((v: any) => (v ?? "").toString().trim())
          .filter(Boolean);
        unified.push({
          id: `t-${t.id}`,
          source: "transactions",
          date: t.transaction_date,
          userId: t.user_id,
          userName: usersMap.get(t.user_id) || "—",
          program: formatProgram(t.account),
          type: isExpense ? "expense" : "income",
          quantity: t.quantity || 0,
          amount: Number(t.amount) || 0,
          boardingFee: Number(t.txemb) || 0,
          profit,
          sellerName: t.seller_id ? sellersMap.get(t.seller_id) || null : null,
          description: descParts.join(" • "),
        });
      });

      (intlRes.data || []).forEach((m: any) => {
        const isExit = m.transaction_type === "exit";
        const descParts = [m.source, m.passenger, m.origin]
          .map((v: any) => (v ?? "").toString().trim())
          .filter(Boolean);
        unified.push({
          id: `i-${m.id}`,
          source: "international_miles",
          date: m.transaction_date,
          userId: m.user_id,
          userName: usersMap.get(m.user_id) || "—",
          program: m.airline || "Internacional",
          type: isExit ? "expense" : "income",
          quantity: isExit ? (m.quantity_used || 0) : (m.quantity_with_bonus || m.quantity_acquired || 0),
          amount: isExit ? Number(m.sale_value) || 0 : Number(m.cost_reais) || 0,
          boardingFee: Number(m.boarding_fee) || 0,
          profit: isExit ? Number(m.net_profit) || 0 : null,
          sellerName: m.seller_id ? sellersMap.get(m.seller_id) || null : null,
          description: descParts.join(" • "),
        });
      });

      unified.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
      setAllTx(unified);
    } catch (e) {
      console.error(e);
      toast({ title: "Erro", description: "Falha ao carregar transações", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const programs = useMemo(() => {
    const set = new Set<string>();
    allTx.forEach(t => set.add(t.program));
    return Array.from(set).sort();
  }, [allTx]);

  const hasFilter = !!(searchName || dateFrom || dateTo || programFilter !== "all" || typeFilter !== "all");

  const filtered = useMemo(() => {
    const term = searchName.trim().toLowerCase();
    return allTx.filter(t => {
      if (term && !t.userName.toLowerCase().includes(term)) return false;
      if (dateFrom && t.date < dateFrom) return false;
      if (dateTo && t.date > dateTo) return false;
      if (programFilter !== "all" && t.program !== programFilter) return false;
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      return true;
    });
  }, [allTx, searchName, dateFrom, dateTo, programFilter, typeFilter]);

  const displayed = hasFilter ? filtered : filtered.slice(0, 20);

  const clearFilters = () => {
    setSearchName("");
    setDateFrom("");
    setDateTo("");
    setProgramFilter("all");
    setTypeFilter("all");
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <History className="h-5 w-5 text-blue-500" />
          <CardTitle className="text-lg font-semibold">Últimas Transações</CardTitle>
          <Badge variant="secondary">
            {hasFilter ? `${displayed.length} resultado(s)` : "Top 20"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap items-end gap-2">
          <div className="relative w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome..."
              value={searchName}
              onChange={e => setSearchName(e.target.value)}
              className="h-9 pl-9"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Data inicial</label>
            <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-9 w-[150px]" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Data final</label>
            <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-9 w-[150px]" />
          </div>
          <div className="w-[180px]">
            <label className="text-xs text-muted-foreground block mb-1">Programa</label>
            <Select value={programFilter} onValueChange={setProgramFilter}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {programs.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="w-[140px]">
            <label className="text-xs text-muted-foreground block mb-1">Tipo</label>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="income">Entrada</SelectItem>
                <SelectItem value="expense">Saída</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {hasFilter && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9">
              <X className="h-4 w-4 mr-1" /> Limpar
            </Button>
          )}
        </div>

        {/* Table */}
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
                <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Tx. Emb.</TableHead>
                <TableHead className="text-right text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Lucro</TableHead>
                <TableHead className="text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Vendedor</TableHead>
                <TableHead className="text-[#9ca3af] font-medium uppercase text-xs tracking-wider">Descrição</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-6 text-muted-foreground">Carregando...</TableCell></TableRow>
              ) : displayed.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-6 text-muted-foreground">Nenhuma transação encontrada.</TableCell></TableRow>
              ) : displayed.map(t => (
                <TableRow key={t.id} className="border-b border-[hsl(var(--border))] hover:bg-[hsl(var(--table-row-hover))]">
                  <TableCell className="whitespace-nowrap">{format(new Date(t.date + "T00:00:00"), "dd/MM/yyyy")}</TableCell>
                  <TableCell className="font-medium uppercase tracking-wide">
                    {t.userId ? (
                      <Link
                        to={`/user-milhas/${t.userId}`}
                        className="text-primary hover:underline"
                      >
                        {t.userName}
                      </Link>
                    ) : (
                      t.userName
                    )}
                  </TableCell>
                  <TableCell>{t.program}</TableCell>
                  <TableCell>
                    {t.type === "income" ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold">
                        <ArrowDownCircle className="h-3.5 w-3.5" /> Entrada
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-500 font-semibold">
                        <ArrowUpCircle className="h-3.5 w-3.5" /> Saída
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(t.quantity)}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.amount ? fmtCur(t.amount) : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.boardingFee ? fmtCur(t.boardingFee) : "—"}</TableCell>
                  <TableCell className={`text-right tabular-nums ${t.profit == null ? "" : t.profit >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                    {t.profit == null ? "—" : fmtCur(t.profit)}
                  </TableCell>
                  <TableCell>{t.sellerName || "—"}</TableCell>
                  <TableCell className="text-muted-foreground whitespace-pre-wrap break-words">{t.description || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}