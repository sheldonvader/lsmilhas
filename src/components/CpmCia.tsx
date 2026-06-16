import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Pencil } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { DatePicker } from "@/components/ui/date-picker";
import { AirportSelect } from "@/components/AirportSelect";
import { format, parseISO } from "date-fns";

const toISO = (d: Date | undefined) => (d ? format(d, "yyyy-MM-dd") : "");
const fromISO = (s: string | null | undefined) => (s ? parseISO(s) : undefined);

type Research = {
  id: string;
  search_date: string;
  airline: string;
  origin: string | null;
  destination: string | null;
  departure_date: string | null;
  return_date: string | null;
  trip_type: string | null;
  cash_price: number;
  boarding_tax: number;
  miles_price: number;
  passengers: number;
  cabin_class: string | null;
  notes: string | null;
  net_value: number | null;
  cpm_company: number | null;
};

type Market = { id: string; ref_date: string; airline: string; market_cpm: number };

const AIRLINES = ["latam", "smiles", "azul", "iberia", "tap", "british", "qatar", "flyingblue", "copa"];

const fmtBRL = (n: number | null | undefined) =>
  (n ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtNum = (n: number | null | undefined) =>
  (n ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 });

function classifyCpm(cpm: number) {
  if (cpm < 26) return { label: "Ruim", color: "bg-red-500" };
  if (cpm < 30) return { label: "Médio", color: "bg-yellow-500" };
  if (cpm < 35) return { label: "Bom", color: "bg-green-500" };
  return { label: "Excelente", color: "bg-blue-500" };
}

const emptyForm = {
  search_date: new Date().toISOString().slice(0, 10),
  airline: "latam",
  origin: "",
  destination: "",
  departure_date: "",
  return_date: "",
  trip_type: "ida",
  cash_price: "",
  boarding_tax: "",
  miles_price: "",
  passengers: "1",
  cabin_class: "economica",
  notes: "",
};

export function CpmCia() {
  const { toast } = useToast();
  const [researches, setResearches] = useState<Research[]>([]);
  const [market, setMarket] = useState<Market[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterAirline, setFilterAirline] = useState<string>("all");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");
  const [filterRoute, setFilterRoute] = useState("");

  const load = async () => {
    setLoading(true);
    const [{ data: r }, { data: m }] = await Promise.all([
      supabase.from("cpm_cia_research").select("*").order("search_date", { ascending: false }),
      supabase.from("cpm_market_reference").select("*").order("ref_date", { ascending: false }),
    ]);
    setResearches((r ?? []) as Research[]);
    setMarket((m ?? []) as Market[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    if (!form.airline || !form.cash_price || !form.miles_price) {
      toast({ title: "Preencha cia, valor e milhas", variant: "destructive" });
      return;
    }
    const payload = {
      search_date: form.search_date,
      airline: form.airline,
      origin: form.origin || null,
      destination: form.destination || null,
      departure_date: form.departure_date || null,
      return_date: form.return_date || null,
      trip_type: form.trip_type,
      cash_price: Number(form.cash_price) || 0,
      boarding_tax: Number(form.boarding_tax) || 0,
      miles_price: Number(form.miles_price) || 0,
      passengers: Number(form.passengers) || 1,
      cabin_class: form.cabin_class,
      notes: form.notes || null,
    };
    const { error } = editingId
      ? await supabase.from("cpm_cia_research").update(payload).eq("id", editingId)
      : await supabase.from("cpm_cia_research").insert(payload);
    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: editingId ? "Pesquisa atualizada" : "Pesquisa salva" });
    setForm(emptyForm);
    setEditingId(null);
    setOpen(false);
    load();
  };

  const handleEdit = (r: Research) => {
    setEditingId(r.id);
    setForm({
      search_date: r.search_date,
      airline: r.airline,
      origin: r.origin ?? "",
      destination: r.destination ?? "",
      departure_date: r.departure_date ?? "",
      return_date: r.return_date ?? "",
      trip_type: r.trip_type ?? "ida",
      cash_price: String(r.cash_price ?? ""),
      boarding_tax: String(r.boarding_tax ?? ""),
      miles_price: String(r.miles_price ?? ""),
      passengers: String(r.passengers ?? "1"),
      cabin_class: r.cabin_class ?? "economica",
      notes: r.notes ?? "",
    });
    setOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir esta pesquisa?")) return;
    const { error } = await supabase.from("cpm_cia_research").delete().eq("id", id);
    if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
    load();
  };

  const filtered = useMemo(() => {
    return researches.filter(r => {
      if (filterAirline !== "all" && r.airline !== filterAirline) return false;
      if (filterFrom && r.search_date < filterFrom) return false;
      if (filterTo && r.search_date > filterTo) return false;
      if (filterRoute) {
        const q = filterRoute.toLowerCase();
        const route = `${r.origin ?? ""} ${r.destination ?? ""}`.toLowerCase();
        if (!route.includes(q)) return false;
      }
      return true;
    });
  }, [researches, filterAirline, filterFrom, filterTo, filterRoute]);

  const marketLookup = (airline: string, date: string): number | null => {
    const matches = market
      .filter(m => m.airline === airline && m.ref_date <= date)
      .sort((a, b) => b.ref_date.localeCompare(a.ref_date));
    return matches[0]?.market_cpm ?? null;
  };

  // Dashboard data
  const avgByAirline = useMemo(() => {
    const map = new Map<string, { sum: number; min: number; max: number; count: number }>();
    researches.forEach(r => {
      const cpm = Number(r.cpm_company) || 0;
      if (!cpm) return;
      const cur = map.get(r.airline) ?? { sum: 0, min: Infinity, max: -Infinity, count: 0 };
      cur.sum += cpm;
      cur.min = Math.min(cur.min, cpm);
      cur.max = Math.max(cur.max, cpm);
      cur.count += 1;
      map.set(r.airline, cur);
    });
    return Array.from(map.entries()).map(([airline, v]) => ({
      airline, avg: v.sum / v.count, min: v.min, max: v.max, count: v.count,
    }));
  }, [researches]);

  const avgGeneral = useMemo(() => {
    const valid = researches.filter(r => Number(r.cpm_company) > 0);
    if (!valid.length) return 0;
    return valid.reduce((s, r) => s + Number(r.cpm_company), 0) / valid.length;
  }, [researches]);

  const cpmByDay = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    researches.forEach(r => {
      const cpm = Number(r.cpm_company) || 0;
      if (!cpm) return;
      const cur = map.get(r.search_date) ?? { sum: 0, count: 0 };
      cur.sum += cpm; cur.count += 1;
      map.set(r.search_date, cur);
    });
    return Array.from(map.entries())
      .map(([date, v]) => ({ date, cpm: Number((v.sum / v.count).toFixed(2)) }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [researches]);

  const avgFor = (airline: string) =>
    avgByAirline.find(a => a.airline === airline)?.avg ?? 0;

  return (
    <div className="space-y-6">
      <Tabs defaultValue="painel" className="w-full">
        <TabsList>
          <TabsTrigger value="painel">Painel Geral</TabsTrigger>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
        </TabsList>

        {/* PAINEL GERAL */}
        <TabsContent value="painel" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Pesquisas de Passagens</CardTitle>
              <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setEditingId(null); setForm(emptyForm); } }}>
                <DialogTrigger asChild>
                  <Button><Plus className="w-4 h-4 mr-1" /> Nova Pesquisa</Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader><DialogTitle>{editingId ? "Editar Pesquisa" : "Nova Pesquisa"}</DialogTitle></DialogHeader>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Data da pesquisa</Label>
                      <DatePicker date={fromISO(form.search_date)} onSelect={d => setForm({ ...form, search_date: toISO(d) })} />
                    </div>
                    <div>
                      <Label>Companhia</Label>
                      <Select value={form.airline} onValueChange={v => setForm({ ...form, airline: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {AIRLINES.map(a => <SelectItem key={a} value={a}>{a.toUpperCase()}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Origem</Label>
                      <AirportSelect value={form.origin} onChange={v => setForm({ ...form, origin: v })} placeholder="GRU - São Paulo" />
                    </div>
                    <div>
                      <Label>Destino</Label>
                      <AirportSelect value={form.destination} onChange={v => setForm({ ...form, destination: v })} placeholder="MIA - Miami" />
                    </div>
                    <div>
                      <Label>Tipo</Label>
                      <Select value={form.trip_type} onValueChange={v => setForm({ ...form, trip_type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ida">Ida</SelectItem>
                          <SelectItem value="ida_volta">Ida e Volta</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Cabine</Label>
                      <Select value={form.cabin_class} onValueChange={v => setForm({ ...form, cabin_class: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="economica">Econômica</SelectItem>
                          <SelectItem value="executiva">Executiva</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Data ida</Label>
                      <DatePicker date={fromISO(form.departure_date)} onSelect={d => setForm({ ...form, departure_date: toISO(d) })} />
                    </div>
                    <div>
                      <Label>Data volta</Label>
                      <DatePicker date={fromISO(form.return_date)} onSelect={d => setForm({ ...form, return_date: toISO(d) })} />
                    </div>
                    <div>
                      <Label>Valor em dinheiro (R$)</Label>
                      <Input type="number" step="0.01" value={form.cash_price}
                        onChange={e => setForm({ ...form, cash_price: e.target.value })} />
                    </div>
                    <div>
                      <Label>Taxa de embarque (R$)</Label>
                      <Input type="number" step="0.01" value={form.boarding_tax}
                        onChange={e => setForm({ ...form, boarding_tax: e.target.value })} />
                    </div>
                    <div>
                      <Label>Milhas</Label>
                      <Input type="number" value={form.miles_price}
                        onChange={e => setForm({ ...form, miles_price: e.target.value })} />
                    </div>
                    <div>
                      <Label>Passageiros</Label>
                      <Input type="number" value={form.passengers}
                        onChange={e => setForm({ ...form, passengers: e.target.value })} />
                    </div>
                    <div className="col-span-2">
                      <Label>Observações</Label>
                      <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                    <Button onClick={handleSave}>Salvar</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Filtros */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <Label>De</Label>
                  <Input type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} />
                </div>
                <div>
                  <Label>Até</Label>
                  <Input type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)} />
                </div>
                <div>
                  <Label>Companhia</Label>
                  <Select value={filterAirline} onValueChange={setFilterAirline}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {AIRLINES.map(a => <SelectItem key={a} value={a}>{a.toUpperCase()}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Rota</Label>
                  <Input placeholder="GRU, MIA..." value={filterRoute} onChange={e => setFilterRoute(e.target.value)} />
                </div>
              </div>

              <div className="overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Cia</TableHead>
                      <TableHead>Origem</TableHead>
                      <TableHead>Destino</TableHead>
                      <TableHead>Ida</TableHead>
                      <TableHead>Volta</TableHead>
                      <TableHead className="text-right">Dinheiro</TableHead>
                      <TableHead className="text-right">Taxa</TableHead>
                      <TableHead className="text-right">Milhas</TableHead>
                      <TableHead className="text-right">Líquido</TableHead>
                      <TableHead className="text-right">CPM Cia</TableHead>
                      <TableHead className="text-right">CPM Balcão</TableHead>
                      <TableHead className="text-right">Spread</TableHead>
                      <TableHead>Class.</TableHead>
                      <TableHead>Obs</TableHead>
                      <TableHead></TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading && <TableRow><TableCell colSpan={17}>Carregando...</TableCell></TableRow>}
                    {!loading && filtered.length === 0 && (
                      <TableRow><TableCell colSpan={17} className="text-center text-muted-foreground">Sem pesquisas</TableCell></TableRow>
                    )}
                    {filtered.map(r => {
                      const cpm = Number(r.cpm_company) || 0;
                      const cls = classifyCpm(cpm);
                      const mkt = marketLookup(r.airline, r.search_date);
                      const spread = mkt != null ? cpm - mkt : null;
                      return (
                        <TableRow key={r.id}>
                          <TableCell>{r.search_date}</TableCell>
                          <TableCell className="uppercase">{r.airline}</TableCell>
                          <TableCell>{r.origin}</TableCell>
                          <TableCell>{r.destination}</TableCell>
                          <TableCell>{r.departure_date ?? "-"}</TableCell>
                          <TableCell>{r.return_date ?? "-"}</TableCell>
                          <TableCell className="text-right">{fmtBRL(r.cash_price)}</TableCell>
                          <TableCell className="text-right">{fmtBRL(r.boarding_tax)}</TableCell>
                          <TableCell className="text-right">{fmtNum(r.miles_price)}</TableCell>
                          <TableCell className="text-right">{fmtBRL(r.net_value)}</TableCell>
                          <TableCell className="text-right font-semibold">{fmtNum(cpm)}</TableCell>
                          <TableCell className="text-right">{mkt != null ? fmtNum(mkt) : "-"}</TableCell>
                          <TableCell className={`text-right ${spread != null && spread < 0 ? "text-red-600" : "text-green-600"}`}>
                            {spread != null ? fmtNum(spread) : "-"}
                          </TableCell>
                          <TableCell><Badge className={`${cls.color} text-white`}>{cls.label}</Badge></TableCell>
                          <TableCell className="max-w-[160px] truncate" title={r.notes ?? ""}>{r.notes}</TableCell>
                          <TableCell>
                            <Button size="icon" variant="ghost" onClick={() => handleEdit(r)}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                          </TableCell>
                          <TableCell>
                            <Button size="icon" variant="ghost" onClick={() => handleDelete(r.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* DASHBOARD */}
        <TabsContent value="dashboard" className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card><CardHeader><CardTitle className="text-sm">CPM médio LATAM</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">{fmtNum(avgFor("latam"))}</CardContent></Card>
            <Card><CardHeader><CardTitle className="text-sm">CPM médio SMILES</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">{fmtNum(avgFor("smiles"))}</CardContent></Card>
            <Card><CardHeader><CardTitle className="text-sm">CPM médio AZUL</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">{fmtNum(avgFor("azul"))}</CardContent></Card>
            <Card><CardHeader><CardTitle className="text-sm">CPM médio geral</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">{fmtNum(avgGeneral)}</CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Evolução do CPM por dia</CardTitle></CardHeader>
            <CardContent style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={cpmByDay}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="cpm" stroke="hsl(var(--primary))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>CPM médio por companhia</CardTitle></CardHeader>
            <CardContent style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={avgByAirline.map(a => ({ ...a, avg: Number(a.avg.toFixed(2)) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="airline" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="avg" fill="hsl(var(--primary))" name="CPM médio" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Resumo por companhia</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cia</TableHead>
                    <TableHead className="text-right">CPM médio</TableHead>
                    <TableHead className="text-right">CPM mínimo</TableHead>
                    <TableHead className="text-right">CPM máximo</TableHead>
                    <TableHead className="text-right">Pesquisas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {avgByAirline.map(a => (
                    <TableRow key={a.airline}>
                      <TableCell className="uppercase">{a.airline}</TableCell>
                      <TableCell className="text-right">{fmtNum(a.avg)}</TableCell>
                      <TableCell className="text-right">{fmtNum(a.min)}</TableCell>
                      <TableCell className="text-right">{fmtNum(a.max)}</TableCell>
                      <TableCell className="text-right">{a.count}</TableCell>
                    </TableRow>
                  ))}
                  {avgByAirline.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Sem dados</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
