import { useState, useEffect, useMemo, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { DollarSign, TrendingUp, TrendingDown, Users } from "lucide-react";
import { CpmCalculator } from "@/components/CpmCalculator";
import { SaleSimulator } from "@/components/SaleSimulator";
import { DatePicker } from "@/components/ui/date-picker";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Line,
  ComposedChart,
} from "recharts";

interface Transaction {
  id: string;
  transaction_date: string;
  amount: number;
  quantity: number;
  transaction_type: string;
  account: string;
  user_id: string | null;
  txemb: number | null;
  cpm_custo: number | null;
  seller_id: string | null;
  source_destination: string;
  pax: number | null;
  passenger: string | null;
  is_paid: boolean;
  installment_anticipation_discount?: number | null;
  is_installment_purchase?: boolean | null;
  card_used?: string | null;
}

interface InternationalMile {
  id: string;
  transaction_date: string;
  transaction_type: string;
  sale_value: number | null;
  net_profit: number | null;
  cost_value: number | null;
  airline: string;
  user_id: string;
  seller_id?: string | null;
  origin?: string | null;
  quantity_used?: number | null;
  passenger?: string | null;
  boarding_fee?: number | null;
  installment_anticipation_discount?: number | null;
  is_installment_purchase?: boolean | null;
  card_used?: string | null;
}

interface UserInfo {
  id: string;
  nome_completo: string | null;
}

interface SellerInfo {
  id: string;
  name: string;
}

const VALID_NATIONAL_ACCOUNTS = ["latam", "smiles", "azul"];

const MONTH_LABELS = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
  "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

const MONTHS = [
  { value: "all", label: "Todos os meses" },
  { value: "1", label: "Janeiro" },
  { value: "2", label: "Fevereiro" },
  { value: "3", label: "Março" },
  { value: "4", label: "Abril" },
  { value: "5", label: "Maio" },
  { value: "6", label: "Junho" },
  { value: "7", label: "Julho" },
  { value: "8", label: "Agosto" },
  { value: "9", label: "Setembro" },
  { value: "10", label: "Outubro" },
  { value: "11", label: "Novembro" },
  { value: "12", label: "Dezembro" },
];

const PROGRAMS = [
  { value: "all", label: "Todos os programas" },
  { value: "latam", label: "Latam" },
  { value: "smiles", label: "Smiles" },
  { value: "azul", label: "Azul" },
  { value: "internacional", label: "Internacional" },
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => ({
  value: String(currentYear - i),
  label: String(currentYear - i),
}));

const parseDateParts = (dateStr: string) => {
  const parts = dateStr.split("-");
  return { year: Number(parts[0]), month: Number(parts[1]), day: Number(parts[2]) };
};

const getDateParts = (d: Date) => ({
  year: d.getFullYear(),
  month: d.getMonth() + 1,
  day: d.getDate(),
});

const formatBRL = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatBRLShort = (value: number) => {
  if (Math.abs(value) >= 1000) {
    return `R$ ${(value / 1000).toFixed(1)}k`;
  }
  return `R$ ${value.toFixed(0)}`;
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md text-sm">
      <p className="font-medium mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color || p.stroke }}>
          {p.name}: {formatBRL(p.value)}
        </p>
      ))}
    </div>
  );
};

const ITEMS_PER_PAGE = 20;

type ViewMode = "day" | "month" | "year";

export const DashboardFinanceiro = () => {
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [month, setMonth] = useState<string>(String(new Date().getMonth() + 1));
  const [year, setYear] = useState<string>(String(currentYear));
  const [program, setProgram] = useState<string>("all");
  const [conta, setConta] = useState<string>("all");
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [intlMiles, setIntlMiles] = useState<InternationalMile[]>([]);
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [sellers, setSellers] = useState<SellerInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [salesPage, setSalesPage] = useState(1);
  const [selectedSeller, setSelectedSeller] = useState<string>("all");

  const dayParts = useMemo(() => getDateParts(selectedDay), [selectedDay]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      const fetchAllTransactions = async () => {
        const allTx: Transaction[] = [];
        const pageSize = 1000;
        let from = 0;
        let hasMore = true;
        while (hasMore) {
          const { data } = await supabase
            .from("transactions")
            .select("id, transaction_date, amount, quantity, transaction_type, account, user_id, txemb, cpm_custo, seller_id, source_destination, pax, passenger, is_paid, installment_anticipation_discount, is_installment_purchase, card_used")
            .in("account", VALID_NATIONAL_ACCOUNTS)
            .range(from, from + pageSize - 1);
          if (data && data.length > 0) {
            allTx.push(...(data as Transaction[]));
            from += pageSize;
            hasMore = data.length === pageSize;
          } else {
            hasMore = false;
          }
        }
        return allTx;
      };

      const [txData, intlRes, usersRes, sellersRes] = await Promise.all([
        fetchAllTransactions(),
        supabase
          .from("international_miles")
          .select("id, transaction_date, transaction_type, sale_value, net_profit, cost_value, airline, user_id, seller_id, origin, quantity_used, passenger, boarding_fee, installment_anticipation_discount, is_installment_purchase, card_used"),
        supabase.from("users").select("id, nome_completo"),
        supabase.from("sellers").select("id, name").order("name"),
      ]);
      setTransactions(txData);
      if (intlRes.data) setIntlMiles(intlRes.data as InternationalMile[]);
      if (usersRes.data) setUsers(usersRes.data as UserInfo[]);
      if (sellersRes.data) setSellers(sellersRes.data as SellerInfo[]);
      setLoading(false);
    };
    fetchData();
  }, []);

  const togglePaid = useCallback(async (txId: string, currentValue: boolean) => {
    const newValue = !currentValue;
    // Optimistic update
    setTransactions(prev => prev.map(tx => tx.id === txId ? { ...tx, is_paid: newValue } : tx));
    const { error } = await supabase
      .from("transactions")
      .update({ is_paid: newValue } as any)
      .eq("id", txId);
    if (error) {
      setTransactions(prev => prev.map(tx => tx.id === txId ? { ...tx, is_paid: currentValue } : tx));
      toast.error("Erro ao atualizar status de pagamento");
    }
  }, []);

  const getSellerName = (sellerId: string | null) => {
    if (!sellerId) return "—";
    const seller = sellers.find(s => s.id === sellerId);
    return seller?.name || sellerId.slice(0, 8);
  };

  const getUserName = (userId: string | null) => {
    if (!userId) return "—";
    const user = users.find(u => u.id === userId);
    return user?.nome_completo || userId.slice(0, 8);
  };

  const contaOptions = useMemo(() => {
    const userIds = new Set<string>();
    transactions.forEach((tx) => { if (tx.user_id) userIds.add(tx.user_id); });
    intlMiles.forEach((mile) => { if (mile.user_id) userIds.add(mile.user_id); });
    const options = Array.from(userIds).map((id) => {
      const user = users.find((u) => u.id === id);
      return { value: id, label: user?.nome_completo || id.slice(0, 8) };
    }).sort((a, b) => a.label.localeCompare(b.label));
    return [{ value: "all", label: "Todas as contas" }, ...options];
  }, [transactions, intlMiles, users]);

  const sellerOptions = useMemo(() => {
    const opts = sellers.map(s => ({ value: s.id, label: s.name }));
    return [{ value: "all", label: "Todos os vendedores" }, ...opts];
  }, [sellers]);

  const filteredNationalTx = useMemo(() => {
    if (program === "internacional") return [];
    return transactions.filter((tx) => {
      const { year: txYear } = parseDateParts(tx.transaction_date);
      if (year !== "all" && txYear !== Number(year)) return false;
      if (program !== "all" && tx.account !== program) return false;
      if (conta !== "all" && tx.user_id !== conta) return false;
      if (selectedSeller !== "all" && tx.seller_id !== selectedSeller) return false;
      return true;
    });
  }, [transactions, year, program, conta, selectedSeller]);

  const filteredIntlMiles = useMemo(() => {
    if (["latam", "smiles", "azul"].includes(program)) return [];
    return intlMiles.filter((m) => {
      const { year: mYear } = parseDateParts(m.transaction_date);
      if (year !== "all" && mYear !== Number(year)) return false;
      if (conta !== "all" && m.user_id !== conta) return false;
      if (selectedSeller !== "all" && m.seller_id !== selectedSeller) return false;
      return true;
    });
  }, [intlMiles, year, program, conta, selectedSeller]);

  const monthNationalTx = useMemo(() => {
    if (month === "all") return filteredNationalTx;
    return filteredNationalTx.filter((tx) => {
      const { month: txMonth } = parseDateParts(tx.transaction_date);
      return txMonth === Number(month);
    });
  }, [filteredNationalTx, month]);

  const monthIntlMiles = useMemo(() => {
    if (month === "all") return filteredIntlMiles;
    return filteredIntlMiles.filter((m) => {
      const { month: mMonth } = parseDateParts(m.transaction_date);
      return mMonth === Number(month);
    });
  }, [filteredIntlMiles, month]);

  const calcKPIs = (natTx: Transaction[], intl: InternationalMile[]) => {
    let faturamento = 0;
    let lucro = 0;
    natTx.forEach((tx) => {
      if (tx.transaction_type === "expense") {
        faturamento += Number(tx.amount) + Number(tx.txemb || 0);
        const custoTotal = (Number(tx.quantity) * Number(tx.cpm_custo || 0)) / 1000;
        lucro += Number(tx.amount) - custoTotal;
      }
    });
    intl.forEach((m) => {
      if (m.transaction_type === "exit") {
        faturamento += Number(m.sale_value || 0) + Number(m.boarding_fee || 0);
        lucro += Number(m.net_profit || 0);
      }
    });
    return { faturamento, lucro };
  };

  const dayNationalTx = useMemo(() => {
    return filteredNationalTx.filter((tx) => {
      const { year: y, month: m, day: d } = parseDateParts(tx.transaction_date);
      return y === dayParts.year && m === dayParts.month && d === dayParts.day;
    });
  }, [filteredNationalTx, dayParts]);

  const dayIntlMiles = useMemo(() => {
    return filteredIntlMiles.filter((m) => {
      const { year: y, month: mo, day: d } = parseDateParts(m.transaction_date);
      return y === dayParts.year && mo === dayParts.month && d === dayParts.day;
    });
  }, [filteredIntlMiles, dayParts]);

  const activeNatTx = useMemo(() => {
    if (viewMode === "day") return dayNationalTx;
    if (viewMode === "month") return monthNationalTx;
    return filteredNationalTx;
  }, [viewMode, dayNationalTx, monthNationalTx, filteredNationalTx]);

  const activeIntl = useMemo(() => {
    if (viewMode === "day") return dayIntlMiles;
    if (viewMode === "month") return monthIntlMiles;
    return filteredIntlMiles;
  }, [viewMode, dayIntlMiles, monthIntlMiles, filteredIntlMiles]);

  const activeKPIs = calcKPIs(activeNatTx, activeIntl);

  // Economia com antecipação de parcelas
  const anticipationSavings = useMemo(() => {
    const sumDiscount = (txs: { installment_anticipation_discount?: number | null; is_installment_purchase?: boolean | null }[]) =>
      txs.reduce((s, t) => s + (t.is_installment_purchase ? Number(t.installment_anticipation_discount || 0) : 0), 0);
    const countInstallment = (txs: { is_installment_purchase?: boolean | null }[]) =>
      txs.filter(t => t.is_installment_purchase).length;

    const sumByCard = (txs: { installment_anticipation_discount?: number | null; is_installment_purchase?: boolean | null; card_used?: string | null }[]) => {
      const map = new Map<string, number>();
      txs.forEach(t => {
        if (!t.is_installment_purchase) return;
        const card = t.card_used || "Outro";
        map.set(card, (map.get(card) || 0) + Number(t.installment_anticipation_discount || 0));
      });
      return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
    };

    const activeAll = [...activeNatTx, ...activeIntl];
    // "Ano" = filtros aplicados sem o recorte de dia/mês
    const yearAll = [...filteredNationalTx, ...filteredIntlMiles];

    return {
      period: sumDiscount(activeAll),
      year: sumDiscount(yearAll),
      count: countInstallment(activeAll),
      byCard: sumByCard(activeAll),
    };
  }, [activeNatTx, activeIntl, filteredNationalTx, filteredIntlMiles]);

  // CPM Geral LATAM - consolidado de todas as contas LATAM
  const cpmLatam = useMemo(() => {
    const latamTx = transactions.filter(t => t.account === "latam");
    const yearNum = parseInt(year);

    // CPM Atual: entradas após a última saída LATAM
    const expenses = latamTx
      .filter(t => t.transaction_type === "expense")
      .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));
    const lastExpenseDate = expenses[0]?.transaction_date;

    const incomesAfterLastExpense = latamTx.filter(t => {
      if (t.transaction_type !== "income") return false;
      if (!lastExpenseDate) return true;
      return t.transaction_date > lastExpenseDate;
    });
    const sumAmountAtual = incomesAfterLastExpense.reduce((s, t) => s + Number(t.amount || 0), 0);
    const sumQtyAtual = incomesAfterLastExpense.reduce((s, t) => s + Number(t.quantity || 0), 0);
    const cpmAtual = sumQtyAtual > 0 ? (sumAmountAtual / sumQtyAtual) * 1000 : null;

    // CPM Anual: entradas LATAM do ano selecionado
    const yearIncomes = latamTx.filter(t => {
      if (t.transaction_type !== "income") return false;
      const d = new Date(t.transaction_date + "T00:00:00");
      return d.getFullYear() === yearNum;
    });
    const sumAmountAno = yearIncomes.reduce((s, t) => s + Number(t.amount || 0), 0);
    const sumQtyAno = yearIncomes.reduce((s, t) => s + Number(t.quantity || 0), 0);
    const cpmAnual = sumQtyAno > 0 ? (sumAmountAno / sumQtyAno) * 1000 : null;

    return { cpmAtual, cpmAnual };
  }, [transactions, year]);

  // CPM de Venda médio por programa (LATAM, Smiles, Azul) — acompanha filtros dia/mês/ano
  const cpmVendaMedia = useMemo(() => {
    const pad = (n: number) => String(n).padStart(2, "0");
    const selStr = `${dayParts.year}-${pad(dayParts.month)}-${pad(dayParts.day)}`;

    const calcProgram = (account: string) => {
      // Média do mês (transações do mês selecionado deste programa)
      const monthTx = monthNationalTx.filter(
        (tx) => tx.transaction_type === "expense" && tx.account === account
      );
      let mAmount = 0, mQty = 0;
      monthTx.forEach((tx) => {
        mAmount += Number(tx.amount || 0);
        mQty += Number(tx.quantity || 0);
      });
      const mes = mQty > 0 ? (mAmount / mQty) * 1000 : null;

      // Média do ano (transações do ano deste programa)
      const yearTx = filteredNationalTx.filter(
        (tx) => tx.transaction_type === "expense" && tx.account === account
      );
      let yAmount = 0, yQty = 0;
      yearTx.forEach((tx) => {
        yAmount += Number(tx.amount || 0);
        yQty += Number(tx.quantity || 0);
      });
      const ano = yQty > 0 ? (yAmount / yQty) * 1000 : null;

      // CPM do dia anterior com vendas (ou último dia com vendas)
      const dayMap = new Map<string, { amount: number; qty: number }>();
      yearTx.forEach((tx) => {
        const e = dayMap.get(tx.transaction_date) || { amount: 0, qty: 0 };
        e.amount += Number(tx.amount || 0);
        e.qty += Number(tx.quantity || 0);
        dayMap.set(tx.transaction_date, e);
      });
      const prevDays = Array.from(dayMap.entries())
        .filter(([d, v]) => d < selStr && v.qty > 0)
        .sort((a, b) => b[0].localeCompare(a[0]));
      const prev = prevDays[0];
      const dia = prev
        ? { cpm: (prev[1].amount / prev[1].qty) * 1000, date: prev[0] }
        : { cpm: null as number | null, date: null as string | null };

      return { dia, mes, ano };
    };

    return {
      latam: calcProgram("latam"),
      smiles: calcProgram("smiles"),
      azul: calcProgram("azul"),
    };
  }, [filteredNationalTx, monthNationalTx, dayParts]);

  // Sales table
  const salesSourceTx = useMemo(() => {
    return activeNatTx.filter(tx => tx.transaction_type === "expense" && tx.seller_id);
  }, [activeNatTx]);

  const salesRows = useMemo(() => {
    const nationalRows = salesSourceTx
      .map(tx => {
        const value = Number(tx.amount) + Number(tx.txemb || 0);
        const profit = Number(tx.amount) - ((Number(tx.quantity) * Number(tx.cpm_custo || 0)) / 1000);
        const cpmVenda = Number(tx.quantity) > 0 ? (Number(tx.amount) / Number(tx.quantity)) * 1000 : 0;
        return {
          id: tx.id,
          sourceType: "national" as const,
          user_id: tx.user_id,
          date: tx.transaction_date,
          program: tx.account,
          owner: getUserName(tx.user_id),
          seller: getSellerName(tx.seller_id),
          value,
          profit,
          profitPct: value !== 0 ? (profit / value) * 100 : 0,
          destination: tx.source_destination,
          quantity: tx.quantity,
          saleAmount: Number(tx.amount),
          cpmVenda,
          pax: tx.pax || 1,
          is_paid: tx.is_paid,
        };
      });

    const intlRows = activeIntl
      .filter(m => m.transaction_type === "exit")
      .map(m => {
        const value = Number(m.sale_value || 0) + Number(m.boarding_fee || 0);
        const profit = Number(m.net_profit || 0);
        const qty = Number(m.quantity_used || 0);
        const cpmVenda = qty > 0 ? (Number(m.sale_value || 0) / qty) * 1000 : 0;
        return {
          id: m.id,
          sourceType: "international" as const,
          user_id: m.user_id,
          date: m.transaction_date,
          program: m.airline,
          owner: getUserName(m.user_id),
          seller: getSellerName(m.seller_id ?? null),
          value,
          profit,
          profitPct: value !== 0 ? (profit / value) * 100 : 0,
          destination: m.origin || "—",
          quantity: Number(m.quantity_used || 0),
          saleAmount: Number(m.sale_value || 0),
          cpmVenda,
          pax: m.passenger ? 1 : 1,
          is_paid: true,
        };
      });

    return [...nationalRows, ...intlRows].sort((a, b) => b.date.localeCompare(a.date));
  }, [salesSourceTx, activeIntl, sellers, users]);

  const sellerBreakdown = useMemo(() => {
    const sellerMap = new Map<string, { name: string; faturamento: number; lucro: number; count: number }>();
    salesRows.forEach((row) => {
      const entry = sellerMap.get(row.seller) || { name: row.seller, faturamento: 0, lucro: 0, count: 0 };
      entry.faturamento += row.value;
      entry.lucro += row.profit;
      entry.count += 1;
      sellerMap.set(row.seller, entry);
    });
    return Array.from(sellerMap.values()).sort((a, b) => b.faturamento - a.faturamento);
  }, [salesRows]);

  const sellerTotalFat = sellerBreakdown.reduce((s, x) => s + x.faturamento, 0);
  const sellerTotalCount = sellerBreakdown.reduce((s, x) => s + x.count, 0);

  const salesTitle = useMemo(() => {
    if (viewMode === "day") {
      const d = selectedDay;
      return `Vendas do Dia - ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
    }
    if (viewMode === "month") {
      const monthLabel = MONTHS.find(m => m.value === month)?.label || month;
      return `Vendas do Mês - ${monthLabel}/${year}`;
    }
    return `Vendas do Ano - ${year}`;
  }, [viewMode, selectedDay, month, year]);

  const sellerSummary = useMemo(() => {
    const map = new Map<string, { name: string; faturamento: number; lucro: number; count: number }>();
    salesRows.forEach(r => {
      const entry = map.get(r.seller) || { name: r.seller, faturamento: 0, lucro: 0, count: 0 };
      entry.faturamento += r.value;
      entry.lucro += r.profit;
      entry.count += 1;
      map.set(r.seller, entry);
    });
    return Array.from(map.values()).sort((a, b) => b.faturamento - a.faturamento);
  }, [salesRows]);

  const totalSalesPages = Math.max(1, Math.ceil(salesRows.length / ITEMS_PER_PAGE));
  const paginatedSalesRows = salesRows.slice((salesPage - 1) * ITEMS_PER_PAGE, salesPage * ITEMS_PER_PAGE);

  useEffect(() => { setSalesPage(1); }, [month, year, program, conta, selectedSeller, viewMode]);

  // Combined monthly chart data
  const monthlyData = useMemo(() => {
    const data = MONTH_LABELS.map((label) => ({
      name: label,
      faturamento: 0,
      lucro: 0,
    }));

    filteredNationalTx.forEach((tx) => {
      const m = parseDateParts(tx.transaction_date).month - 1;
      if (tx.transaction_type === "expense") {
        const amt = Number(tx.amount);
        const txemb = Number(tx.txemb || 0);
        data[m].faturamento += amt + txemb;
        const custoTotal = (Number(tx.quantity) * Number(tx.cpm_custo || 0)) / 1000;
        data[m].lucro += amt - custoTotal;
      }
    });

    filteredIntlMiles.forEach((mile) => {
      const m = parseDateParts(mile.transaction_date).month - 1;
      if (mile.transaction_type === "exit") {
        data[m].faturamento += Number(mile.sale_value || 0);
        data[m].lucro += Number(mile.net_profit || 0);
      }
    });

    return data;
  }, [filteredNationalTx, filteredIntlMiles]);

  const activeLabel = viewMode === "day" ? "Dia" : viewMode === "month" ? "Mês" : "Ano";

  const formatDateBR = (dateStr: string) => {
    const { year: y, month: m, day: d } = parseDateParts(dateStr);
    return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">Modo de Visualização</span>
              <div className="flex rounded-lg border overflow-hidden">
                {([["day", "Dia"], ["month", "Mês"], ["year", "Ano"]] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-4 py-2 text-sm font-medium transition-colors ${
                      viewMode === mode
                        ? "bg-primary text-primary-foreground"
                        : "bg-background hover:bg-muted"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className={`text-xs font-medium ${viewMode === "day" ? "text-muted-foreground" : "text-muted-foreground/50"}`}>
                Dia {viewMode !== "day" && <span className="text-[10px]">(inativo)</span>}
              </span>
              <DatePicker
                date={selectedDay}
                onSelect={(d) => { if (d) setSelectedDay(d); }}
                className={`w-[180px] ${viewMode !== "day" ? "opacity-50" : ""}`}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className={`text-xs font-medium ${viewMode !== "year" ? "text-muted-foreground" : "text-muted-foreground/50"}`}>
                Mês {viewMode === "year" && <span className="text-[10px]">(inativo)</span>}
              </span>
              <Select value={month} onValueChange={setMonth} disabled={viewMode === "year"}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">Ano</span>
              <Select value={year} onValueChange={setYear}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {YEARS.map((y) => (
                    <SelectItem key={y.value} value={y.value}>{y.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">Programa</span>
              <Select value={program} onValueChange={setProgram}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROGRAMS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">Conta</span>
              <Select value={conta} onValueChange={setConta}>
                <SelectTrigger className="w-[220px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {contaOptions.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">Vendedor</span>
              <Select value={selectedSeller} onValueChange={setSelectedSeller}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sellerOptions.map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards - Grid organizado */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6 h-28" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Faturamento */}
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Faturamento ({activeLabel})</span>
                <div className="p-2 rounded-lg bg-[hsl(var(--success))]/10">
                  <DollarSign className="h-4 w-4 text-[hsl(var(--success))]" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[hsl(var(--success))]">
                {formatBRL(activeKPIs.faturamento)}
              </p>
            </CardContent>
          </Card>

          {/* Lucro */}
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Lucro ({activeLabel})</span>
                <div className={`p-2 rounded-lg ${activeKPIs.lucro >= 0 ? "bg-[hsl(var(--success))]/10" : "bg-[hsl(var(--danger))]/10"}`}>
                  {activeKPIs.lucro >= 0
                    ? <TrendingUp className="h-4 w-4 text-[hsl(var(--success))]" />
                    : <TrendingDown className="h-4 w-4 text-[hsl(var(--danger))]" />}
                </div>
              </div>
              <p className={`text-2xl font-bold ${activeKPIs.lucro >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                {formatBRL(activeKPIs.lucro)}
              </p>
            </CardContent>
          </Card>

          {/* Vendas Vendedor - resumo agrupado */}
          <Card className="hover:shadow-md transition-shadow border-[hsl(var(--success))]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Vendas Vendedor ({activeLabel})</span>
                <div className="p-2 rounded-lg bg-[hsl(var(--success))]/10">
                  <Users className="h-4 w-4 text-[hsl(var(--success))]" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[hsl(var(--success))]">
                {sellerTotalCount} vendas
              </p>
              {sellerBreakdown.length > 0 && (
                <div className="mt-2 space-y-1">
                  {sellerBreakdown.map((s, i) => (
                    <div key={i} className="flex justify-between text-xs text-muted-foreground">
                      <span className="truncate mr-2">{s.name}</span>
                      <span className="font-medium whitespace-nowrap">{s.count}x • {formatBRL(s.faturamento)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Faturamento Vendedor */}
          <Card className="hover:shadow-md transition-shadow border-[hsl(var(--success))]">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Fat. Vendedor ({activeLabel})</span>
                <div className="p-2 rounded-lg bg-[hsl(var(--success))]/10">
                  <DollarSign className="h-4 w-4 text-[hsl(var(--success))]" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[hsl(var(--success))]">
                {formatBRL(sellerTotalFat)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* CPM Geral LATAM */}
      {!loading && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <Card className="hover:shadow-md transition-shadow border-primary/40">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  CPM Geral LATAM
                </span>
                <div className="p-2 rounded-lg bg-primary/10">
                  <TrendingUp className="h-4 w-4 text-primary" />
                </div>
              </div>
              {cpmLatam.cpmAtual === null && cpmLatam.cpmAnual === null ? (
                <p className="text-sm text-muted-foreground">Sem dados suficientes</p>
              ) : (
                <div className="space-y-1">
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm text-muted-foreground">CPM atual:</span>
                    <span className="text-lg font-bold text-foreground">
                      {cpmLatam.cpmAtual !== null ? formatBRL(cpmLatam.cpmAtual) : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm text-muted-foreground">CPM anual:</span>
                    <span className="text-lg font-bold text-foreground">
                      {cpmLatam.cpmAnual !== null ? formatBRL(cpmLatam.cpmAnual) : "—"}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Economia com antecipação */}
          <Card className="hover:shadow-md transition-shadow border-[hsl(var(--success))]/40">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Economia c/ Antecipação ({activeLabel})
                </span>
                <div className="p-2 rounded-lg bg-[hsl(var(--success))]/10">
                  <DollarSign className="h-4 w-4 text-[hsl(var(--success))]" />
                </div>
              </div>
              {anticipationSavings.count === 0 ? (
                <p className="text-sm text-muted-foreground">Sem compras antecipadas no período</p>
              ) : (
                <div className="space-y-1">
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm text-muted-foreground">Total:</span>
                    <span className="text-lg font-bold text-[hsl(var(--success))]">
                      {formatBRL(anticipationSavings.period)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm text-muted-foreground">No ano:</span>
                    <span className="text-sm font-semibold text-foreground">
                      {formatBRL(anticipationSavings.year)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm text-muted-foreground">Compras:</span>
                    <span className="text-sm font-semibold text-foreground">{anticipationSavings.count}</span>
                  </div>
                  {anticipationSavings.byCard.length > 0 && (
                    <div className="pt-1 mt-1 border-t border-border/40 space-y-0.5">
                      {anticipationSavings.byCard.map(([card, val]) => (
                        <div key={card} className="flex justify-between text-xs text-muted-foreground">
                          <span>{card}</span>
                          <span className="font-medium">{formatBRL(val)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* CPM de Venda médio por programa */}
          {([
            { key: "latam", label: "LATAM" },
            { key: "smiles", label: "Smiles" },
            { key: "azul", label: "Azul" },
          ] as const).map(({ key, label }) => {
            const data = cpmVendaMedia[key];
            return (
              <Card key={key} className="hover:shadow-md transition-shadow border-primary/40">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      CPM Venda · {label}
                    </span>
                    <div className="p-2 rounded-lg bg-primary/10">
                      <TrendingUp className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between items-baseline">
                      <span className="text-sm text-muted-foreground">
                        CPM dia{data.dia.date ? ` (${formatDateBR(data.dia.date)})` : ""}:
                      </span>
                      <span className="text-lg font-bold text-foreground">
                        {data.dia.cpm !== null ? formatBRL(data.dia.cpm) : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-sm text-muted-foreground">CPM mês:</span>
                      <span className="text-lg font-bold text-foreground">
                        {data.mes !== null ? formatBRL(data.mes) : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline">
                      <span className="text-sm text-muted-foreground">CPM ano:</span>
                      <span className="text-lg font-bold text-foreground">
                        {data.ano !== null ? formatBRL(data.ano) : "—"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Combined Chart - Faturamento + Lucro */}
      {!loading && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Faturamento e Lucro Mensal - {year}</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis tickFormatter={formatBRLShort} className="text-xs" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <ReferenceLine y={0} stroke="#888" strokeDasharray="3 3" />
                <Bar dataKey="faturamento" name="Faturamento" fill="hsl(142, 71%, 45%)" radius={[4, 4, 0, 0]} barSize={28} />
                <Line type="monotone" dataKey="lucro" name="Lucro" stroke="hsl(217, 91%, 60%)" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Resumo por Vendedor */}
      {!loading && sellerSummary.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5 text-[hsl(var(--success))]" />
              Resumo por Vendedor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left px-4 py-3 font-semibold">Vendedor</th>
                    <th className="text-right px-4 py-3 font-semibold">Qtd Vendas</th>
                    <th className="text-right px-4 py-3 font-semibold">Faturamento</th>
                    <th className="text-right px-4 py-3 font-semibold">Lucro</th>
                    <th className="text-right px-4 py-3 font-semibold">% Lucro</th>
                    <th className="text-right px-4 py-3 font-semibold">Comissão (2%)</th>
                  </tr>
                </thead>
                <tbody>
                  {sellerSummary.map((s, i) => {
                    const pct = s.faturamento !== 0 ? (s.lucro / s.faturamento) * 100 : 0;
                    const comissao = s.faturamento * 0.02;
                    return (
                      <tr key={i} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-medium">{s.name}</td>
                        <td className="px-4 py-3 text-right">{s.count}</td>
                        <td className="px-4 py-3 text-right font-medium">{formatBRL(s.faturamento)}</td>
                        <td className={`px-4 py-3 text-right font-bold ${s.lucro >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                          {formatBRL(s.lucro)}
                        </td>
                        <td className={`px-4 py-3 text-right font-medium ${pct >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                          {pct.toFixed(2)}%
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-[hsl(var(--success))]">{formatBRL(comissao)}</td>
                      </tr>
                    );
                  })}
                  {(() => {
                    const totFat = sellerSummary.reduce((s, x) => s + x.faturamento, 0);
                    const totLucro = sellerSummary.reduce((s, x) => s + x.lucro, 0);
                    const totPct = totFat !== 0 ? (totLucro / totFat) * 100 : 0;
                    const totComissao = totFat * 0.02;
                    return (
                      <tr className="bg-muted/50 font-bold">
                        <td className="px-4 py-3">Total</td>
                        <td className="px-4 py-3 text-right">{sellerSummary.reduce((s, x) => s + x.count, 0)}</td>
                        <td className="px-4 py-3 text-right">{formatBRL(totFat)}</td>
                        <td className="px-4 py-3 text-right">{formatBRL(totLucro)}</td>
                        <td className={`px-4 py-3 text-right ${totPct >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                          {totPct.toFixed(2)}%
                        </td>
                        <td className="px-4 py-3 text-right text-[hsl(var(--success))]">{formatBRL(totComissao)}</td>
                      </tr>
                    );
                  })()}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Calculadora de CPM */}
      <CpmCalculator />

      {/* Simulador de Venda */}
      <SaleSimulator />

      {/* Tabela de Vendas Detalhadas com coluna Pagamento */}
      {!loading && salesRows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-[hsl(var(--success))]" />
              {salesTitle} ({salesRows.length} registros)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left px-3 py-3 font-semibold">Data</th>
                    <th className="text-left px-3 py-3 font-semibold">Programa</th>
                    <th className="text-left px-3 py-3 font-semibold">Conta</th>
                    <th className="text-left px-3 py-3 font-semibold">Vendedor</th>
                    <th className="text-left px-3 py-3 font-semibold">Destino</th>
                    <th className="text-right px-3 py-3 font-semibold">Pontos</th>
                    <th className="text-right px-3 py-3 font-semibold">CPM Venda</th>
                    <th className="text-right px-3 py-3 font-semibold">Faturamento</th>
                    <th className="text-right px-3 py-3 font-semibold">Lucro</th>
                    <th className="text-right px-3 py-3 font-semibold">% Lucro</th>
                    <th className="text-center px-3 py-3 font-semibold">Pagamento</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSalesRows.map((r) => (
                    <tr key={r.id} className="border-b hover:bg-muted/30 transition-colors">
                      <td className="px-3 py-2.5">
                        {r.user_id ? (
                          <a href={`/user-milhas/${r.user_id}`} className="text-primary hover:underline cursor-pointer" title="Abrir transação">
                            {formatDateBR(r.date)}
                          </a>
                        ) : formatDateBR(r.date)}
                      </td>
                      <td className="px-3 py-2.5 capitalize">{r.program}</td>
                      <td className="px-3 py-2.5">
                        {r.user_id ? (
                          <a href={`/user-milhas/${r.user_id}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline cursor-pointer" title="Abrir conta em nova aba">
                            {r.owner}
                          </a>
                        ) : r.owner}
                      </td>
                      <td className="px-3 py-2.5 font-medium">{r.seller}</td>
                      <td className="px-3 py-2.5">{r.destination}</td>
                      <td className="px-3 py-2.5 text-right">{r.quantity.toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2.5 text-right font-medium">{formatBRL(r.cpmVenda)}</td>
                      <td className="px-3 py-2.5 text-right font-medium">
                        {r.user_id ? (
                          <a href={`/user-milhas/${r.user_id}`} className="text-primary hover:underline cursor-pointer" title="Abrir transação">
                            {formatBRL(r.value)}
                          </a>
                        ) : formatBRL(r.value)}
                      </td>
                      <td className={`px-3 py-2.5 text-right font-bold ${r.profit >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                        {formatBRL(r.profit)}
                      </td>
                      <td className={`px-3 py-2.5 text-right font-medium ${r.profitPct >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                        {r.profitPct.toFixed(2)}%
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Switch
                            checked={r.is_paid}
                            onCheckedChange={() => r.sourceType === "national" && togglePaid(r.id, r.is_paid)}
                            disabled={r.sourceType === "international"}
                            className="scale-75"
                          />
                          <Badge variant={r.is_paid ? "default" : "destructive"} className="text-[10px] px-1.5 py-0">
                            {r.sourceType === "international" ? "N/A" : r.is_paid ? "Pago" : "Não pago"}
                          </Badge>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(() => {
                    const totFat = salesRows.reduce((s, r) => s + r.value, 0);
                    const totLucro = salesRows.reduce((s, r) => s + r.profit, 0);
                    const totPct = totFat !== 0 ? (totLucro / totFat) * 100 : 0;
                    const totAmount = salesRows.reduce((s, r) => s + r.saleAmount, 0);
                    const totQty = salesRows.reduce((s, r) => s + r.quantity, 0);
                    const totCpmVenda = totQty > 0 ? (totAmount / totQty) * 1000 : 0;
                    return (
                      <tr className="bg-muted/50 font-bold border-t-2">
                        <td className="px-3 py-3" colSpan={5}>Total</td>
                        <td className="px-3 py-3 text-right">{totQty.toLocaleString("pt-BR")}</td>
                        <td className="px-3 py-3 text-right">{formatBRL(totCpmVenda)}</td>
                        <td className="px-3 py-3 text-right">{formatBRL(totFat)}</td>
                        <td className={`px-3 py-3 text-right ${totLucro >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                          {formatBRL(totLucro)}
                        </td>
                        <td className={`px-3 py-3 text-right ${totPct >= 0 ? "text-[hsl(var(--success))]" : "text-[hsl(var(--danger))]"}`}>
                          {totPct.toFixed(2)}%
                        </td>
                        <td></td>
                      </tr>
                    );
                  })()}
                </tbody>
              </table>
            </div>
            {totalSalesPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <span className="text-sm text-muted-foreground">
                  Página {salesPage} de {totalSalesPages}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSalesPage(p => Math.max(1, p - 1))}
                    disabled={salesPage === 1}
                    className="px-3 py-1 text-sm border rounded-md disabled:opacity-50 hover:bg-muted transition-colors"
                  >
                    Anterior
                  </button>
                  <button
                    onClick={() => setSalesPage(p => Math.min(totalSalesPages, p + 1))}
                    disabled={salesPage === totalSalesPages}
                    className="px-3 py-1 text-sm border rounded-md disabled:opacity-50 hover:bg-muted transition-colors"
                  >
                    Próxima
                  </button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
