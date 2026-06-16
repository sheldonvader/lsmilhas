import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { toast } from "@/hooks/use-toast";
import { Plus, Search, Pencil, Trash2, CheckCircle, Clock, AlertTriangle, CreditCard, Users, DollarSign, AlertCircle, Settings, ShieldCheck, ShieldAlert, Ban, MinusCircle } from "lucide-react";
import { User } from "@/types";

interface ClubeMilhas {
  id: string;
  usuario_id: string;
  programa_milhas: string;
  valor_clube: number;
  dia_vencimento: number;
  cartao_nome: string | null;
  cartao_final: string | null;
  status_pagamento_mes: string;
  data_pagamento: string | null;
  observacoes: string | null;
  verificado_site: boolean;
  data_vencimento: string | null;
  data_proximo_pagamento: string | null;
  created_at: string;
  updated_at: string;
}

interface ClubeWithUser extends ClubeMilhas {
  userName: string;
}

interface Cartao {
  id: string;
  nome: string;
  final: string | null;
  bandeira: string | null;
  observacoes: string | null;
}

const PROGRAMAS = ["LATAM PASS", "SMILES", "LIVELO", "TUDO AZUL"];

function getStatusVisual(status: string, diaVencimento: number): { label: string; color: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode } {
  if (status === "DESATIVADO") {
    return { label: "DESATIVADO", color: "outline", icon: <Ban className="h-3 w-3" /> };
  }
  if (status === "SEM CLUBE") {
    return { label: "SEM CLUBE", color: "secondary", icon: <MinusCircle className="h-3 w-3" /> };
  }
  if (status === "PAGO") {
    return { label: "OK", color: "default", icon: <CheckCircle className="h-3 w-3" /> };
  }
  if (status === "VENCIDO") {
    return { label: "VENCIDO", color: "destructive", icon: <AlertTriangle className="h-3 w-3" /> };
  }
  const hoje = new Date().getDate();
  if (diaVencimento >= hoje) {
    return { label: "A VENCER", color: "secondary", icon: <Clock className="h-3 w-3" /> };
  }
  return { label: "VENCIDO", color: "destructive", icon: <AlertTriangle className="h-3 w-3" /> };
}

type StatusGroupKey = "PAGO" | "A_VENCER" | "VENCIDO" | "SEM_CLUBE" | "DESATIVADO";

function getStatusGroup(c: { status_pagamento_mes: string; dia_vencimento: number }): StatusGroupKey {
  if (c.status_pagamento_mes === "DESATIVADO") return "DESATIVADO";
  if (c.status_pagamento_mes === "SEM CLUBE") return "SEM_CLUBE";
  if (c.status_pagamento_mes === "PAGO") return "PAGO";
  const sv = getStatusVisual(c.status_pagamento_mes, c.dia_vencimento);
  return sv.label === "VENCIDO" ? "VENCIDO" : "A_VENCER";
}

const emptyForm = {
  usuario_id: "",
  programa_milhas: "",
  valor_clube: 0,
  valor_clube_text: "",
  dia_vencimento: 1,
  cartao_nome: "",
  cartao_final: "",
  status_pagamento_mes: "PENDENTE",
  data_pagamento: "",
  observacoes: "",
  data_vencimento: "",
  data_proximo_pagamento: "",
};

export function ClubesMilhas() {
  const [clubes, setClubes] = useState<ClubeWithUser[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [isCartoesOpen, setIsCartoesOpen] = useState(false);
  const [editingCartao, setEditingCartao] = useState<Cartao | null>(null);
  const [cartaoForm, setCartaoForm] = useState({ nome: "", final: "", bandeira: "", observacoes: "" });

  // Filters
  const [searchName, setSearchName] = useState("");
  const [filterPrograma, setFilterPrograma] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCartao, setFilterCartao] = useState("");
  const [filterVencimento, setFilterVencimento] = useState("");
  const [userSearch, setUserSearch] = useState("");

  const fetchData = async () => {
    setIsLoading(true);
    const [clubesRes, usersRes, cartoesRes] = await Promise.all([
      supabase.from("clubes_milhas").select("*").order("dia_vencimento"),
      supabase.from("users").select("*").order("nome_completo"),
      (supabase as any).from("cartoes").select("*").order("nome"),
    ]);

    if (clubesRes.error) {
      toast({ title: "Erro", description: "Erro ao carregar clubes", variant: "destructive" });
      setIsLoading(false);
      return;
    }

    const usersData = (usersRes.data || []) as User[];
    setUsers(usersData);
    setCartoes(((cartoesRes.data || []) as unknown) as Cartao[]);

    const userMap = new Map(usersData.map(u => [u.id, u.nome_completo || u.email || "Sem nome"]));
    const merged: ClubeWithUser[] = (clubesRes.data || []).map((c: any) => ({
      ...c,
      userName: userMap.get(c.usuario_id) || "Usuário desconhecido",
    }));
    setClubes(merged);
    setIsLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const filtered = useMemo(() => {
    return clubes.filter(c => {
      const status = getStatusVisual(c.status_pagamento_mes, c.dia_vencimento);
      if (searchName && !c.userName.toLowerCase().includes(searchName.toLowerCase())) return false;
      if (filterPrograma !== "all" && c.programa_milhas !== filterPrograma) return false;
      if (filterStatus !== "all" && status.label !== filterStatus) return false;
      if (filterCartao && !(c.cartao_nome || "").toLowerCase().includes(filterCartao.toLowerCase())) return false;
      if (filterVencimento && String(c.dia_vencimento) !== filterVencimento) return false;
      return true;
    });
  }, [clubes, searchName, filterPrograma, filterStatus, filterCartao, filterVencimento]);

  const statusGroups = useMemo(() => {
    const groups: Record<StatusGroupKey, ClubeWithUser[]> = {
      PAGO: [], A_VENCER: [], VENCIDO: [], SEM_CLUBE: [], DESATIVADO: [],
    };
    filtered.forEach(c => { groups[getStatusGroup(c)].push(c); });
    return groups;
  }, [filtered]);

  // Dashboard stats
  const stats = useMemo(() => {
    const total = clubes.length;
    const valorTotal = clubes.reduce((s, c) => s + Number(c.valor_clube), 0);
    const pagos = clubes.filter(c => c.status_pagamento_mes === "PAGO");
    const valorPago = pagos.reduce((s, c) => s + Number(c.valor_clube), 0);
    const pendentes = clubes.filter(c => c.status_pagamento_mes === "PENDENTE");
    const valorPendente = pendentes.reduce((s, c) => s + Number(c.valor_clube), 0);
    const hoje = new Date().getDate();
    const vencidos = pendentes.filter(c => c.dia_vencimento < hoje).length;
    const aVencer = pendentes.filter(c => c.dia_vencimento >= hoje).length;
    return { total, valorTotal, valorPago, valorPendente, vencidos, aVencer };
  }, [clubes]);

  const handleSave = async () => {
    if (!form.usuario_id || !form.programa_milhas) {
      toast({ title: "Erro", description: "Preencha usuário e programa", variant: "destructive" });
      return;
    }

    const payload = {
      usuario_id: form.usuario_id,
      programa_milhas: form.programa_milhas,
      valor_clube: form.valor_clube,
      dia_vencimento: form.dia_vencimento,
      cartao_nome: form.cartao_nome || null,
      cartao_final: form.cartao_final || null,
      status_pagamento_mes: form.status_pagamento_mes,
      data_pagamento: form.data_pagamento || null,
      observacoes: form.observacoes || null,
      data_vencimento: form.data_vencimento || null,
      data_proximo_pagamento: form.data_proximo_pagamento || null,
    };

    let error;
    if (editingId) {
      ({ error } = await supabase.from("clubes_milhas").update(payload).eq("id", editingId));
    } else {
      ({ error } = await supabase.from("clubes_milhas").insert(payload));
    }

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Sucesso", description: editingId ? "Clube atualizado" : "Clube cadastrado" });
    setIsFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    fetchData();
  };

  const handleEdit = (c: ClubeWithUser) => {
    setForm({
      usuario_id: c.usuario_id,
      programa_milhas: c.programa_milhas,
      valor_clube: c.valor_clube,
      valor_clube_text: String(c.valor_clube).replace(".", ","),
      dia_vencimento: c.dia_vencimento,
      cartao_nome: c.cartao_nome || "",
      cartao_final: c.cartao_final || "",
      status_pagamento_mes: c.status_pagamento_mes,
      data_pagamento: c.data_pagamento || "",
      observacoes: c.observacoes || "",
      data_vencimento: c.data_vencimento || "",
      data_proximo_pagamento: c.data_proximo_pagamento || "",
    });
    setEditingId(c.id);
    setIsFormOpen(true);
  };

  const handleToggleStatus = async (c: ClubeWithUser, newStatus: string) => {
    const { error } = await supabase.from("clubes_milhas").update({
      status_pagamento_mes: newStatus,
      data_pagamento: newStatus === "PAGO" ? new Date().toISOString().split("T")[0] : null,
    }).eq("id", c.id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Status atualizado" });
      fetchData();
    }
  };

  const handleToggleVerificado = async (c: ClubeWithUser) => {
    const novo = !c.verificado_site;
    setClubes(prev => prev.map(x => x.id === c.id ? { ...x, verificado_site: novo } : x));
    const { error } = await (supabase as any)
      .from("clubes_milhas")
      .update({ verificado_site: novo })
      .eq("id", c.id);
    if (error) {
      setClubes(prev => prev.map(x => x.id === c.id ? { ...x, verificado_site: !novo } : x));
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: novo ? "Marcado como verificado no site" : "Marcado como não verificado" });
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    const { error } = await supabase.from("clubes_milhas").delete().eq("id", deletingId);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Clube removido" });
      fetchData();
    }
    setDeletingId(null);
  };

  const handleSaveCartao = async () => {
    if (!cartaoForm.nome.trim()) {
      toast({ title: "Erro", description: "Informe o nome do cartão", variant: "destructive" });
      return;
    }
    const payload = {
      nome: cartaoForm.nome.trim(),
      final: cartaoForm.final || null,
      bandeira: cartaoForm.bandeira || null,
      observacoes: cartaoForm.observacoes || null,
    };
    const { error } = editingCartao
      ? await (supabase as any).from("cartoes").update(payload).eq("id", editingCartao.id)
      : await (supabase as any).from("cartoes").insert(payload);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: editingCartao ? "Cartão atualizado" : "Cartão cadastrado" });
    setEditingCartao(null);
    setCartaoForm({ nome: "", final: "", bandeira: "", observacoes: "" });
    fetchData();
  };

  const handleEditCartao = (c: Cartao) => {
    setEditingCartao(c);
    setCartaoForm({
      nome: c.nome,
      final: c.final || "",
      bandeira: c.bandeira || "",
      observacoes: c.observacoes || "",
    });
  };

  const handleDeleteCartao = async (id: string) => {
    const { error } = await (supabase as any).from("cartoes").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Cartão removido" });
      fetchData();
    }
  };

  const filteredUsers = users.filter(u =>
    !userSearch || (u.nome_completo || u.email || "").toLowerCase().includes(userSearch.toLowerCase())
  );

  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div className="space-y-6">
      {/* Dashboard Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Users className="h-4 w-4" /> Clubes Ativos</div>
            <p className="text-2xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><DollarSign className="h-4 w-4" /> Total Mensal</div>
            <p className="text-2xl font-bold">{fmt(stats.valorTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><CheckCircle className="h-4 w-4 text-green-500" /> Pago</div>
            <p className="text-2xl font-bold text-green-600">{fmt(stats.valorPago)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><Clock className="h-4 w-4 text-yellow-500" /> Pendente</div>
            <p className="text-2xl font-bold text-yellow-600">{fmt(stats.valorPendente)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><AlertTriangle className="h-4 w-4 text-red-500" /> Vencidos</div>
            <p className="text-2xl font-bold text-red-600">{stats.vencidos}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3 px-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1"><AlertCircle className="h-4 w-4 text-yellow-500" /> A Vencer</div>
            <p className="text-2xl font-bold text-yellow-600">{stats.aVencer}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <Label className="text-xs">Buscar Usuário</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Nome do usuário..." value={searchName} onChange={e => setSearchName(e.target.value)} className="pl-8" />
              </div>
            </div>
            <div className="w-[180px]">
              <Label className="text-xs">Programa</Label>
              <Select value={filterPrograma} onValueChange={setFilterPrograma}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {PROGRAMAS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="w-[150px]">
              <Label className="text-xs">Status</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="OK">OK</SelectItem>
                  <SelectItem value="A VENCER">A Vencer</SelectItem>
                  <SelectItem value="VENCIDO">Vencido</SelectItem>
                  <SelectItem value="SEM CLUBE">Sem Clube</SelectItem>
                  <SelectItem value="DESATIVADO">Desativado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-[120px]">
              <Label className="text-xs">Vencimento</Label>
              <Select value={filterVencimento || "all"} onValueChange={v => setFilterVencimento(v === "all" ? "" : v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  <SelectItem value="all">Todos</SelectItem>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                    <SelectItem key={d} value={String(d)}>Dia {d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-[150px]">
              <Label className="text-xs">Cartão</Label>
              <Input placeholder="Cartão..." value={filterCartao} onChange={e => setFilterCartao(e.target.value)} />
            </div>
            <Button onClick={() => { setForm(emptyForm); setEditingId(null); setIsFormOpen(true); }} className="gap-1">
              <Plus className="h-4 w-4" /> Novo Clube
            </Button>
            <Button variant="outline" onClick={() => { setEditingCartao(null); setCartaoForm({ nome: "", final: "", bandeira: "", observacoes: "" }); setIsCartoesOpen(true); }} className="gap-1">
              <Settings className="h-4 w-4" /> Gerenciar Cartões
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tables split by status */}
      {[
        { title: "Pago", list: statusGroups.PAGO, icon: <CheckCircle className="h-4 w-4 text-green-500" /> },
        { title: "A Vencer", list: statusGroups.A_VENCER, icon: <Clock className="h-4 w-4 text-yellow-500" /> },
        { title: "Vencido", list: statusGroups.VENCIDO, icon: <AlertTriangle className="h-4 w-4 text-red-500" /> },
        { title: "Sem Clube", list: statusGroups.SEM_CLUBE, icon: <MinusCircle className="h-4 w-4 text-muted-foreground" /> },
        { title: "Desativado", list: statusGroups.DESATIVADO, icon: <Ban className="h-4 w-4 text-muted-foreground" /> },
      ].map(section => (
        <Card key={section.title}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              {section.icon} {section.title}
              <Badge variant="secondary" className="ml-1">{section.list.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Programa</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Cartão</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Pagamento</TableHead>
                    <TableHead>Próx. Pagamento</TableHead>
                    <TableHead>Obs</TableHead>
                    <TableHead>Verificado</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">Carregando...</TableCell></TableRow>
                  ) : section.list.length === 0 ? (
                    <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">Nenhum clube nesta seção</TableCell></TableRow>
                  ) : section.list.map((c, idx) => {
                    const sv = getStatusVisual(c.status_pagamento_mes, c.dia_vencimento);
                    const hoje = new Date().getDate();
                    const diasParaVencer = c.dia_vencimento - hoje;
                    const alertaProximo = c.status_pagamento_mes === "PENDENTE" && diasParaVencer >= 0 && diasParaVencer <= 3;
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="text-muted-foreground font-mono text-sm">{idx + 1}</TableCell>
                        <TableCell className="font-medium">{c.userName}</TableCell>
                        <TableCell>{c.programa_milhas}</TableCell>
                        <TableCell>{fmt(Number(c.valor_clube))}</TableCell>
                        <TableCell>
                          <span className="font-mono">Dia {c.dia_vencimento}</span>
                          {alertaProximo && <span className="ml-1 text-yellow-600 text-xs">⚠️</span>}
                        </TableCell>
                        <TableCell>
                          {c.cartao_nome && <span>{c.cartao_nome}</span>}
                          {c.cartao_final && <span className="text-muted-foreground ml-1">****{c.cartao_final}</span>}
                        </TableCell>
                        <TableCell>
                          <Badge variant={sv.color} className="gap-1">
                            {sv.icon} {sv.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{c.data_pagamento ? c.data_pagamento.split("-").reverse().map((p, i) => i === 2 ? p.slice(2) : p).join("-") : "-"}</TableCell>
                        <TableCell className="text-sm">{c.data_proximo_pagamento ? c.data_proximo_pagamento.split("-").reverse().map((p, i) => i === 2 ? p.slice(2) : p).join("-") : "-"}</TableCell>
                        <TableCell className="text-sm max-w-[150px] truncate">{c.observacoes || "-"}</TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => handleToggleVerificado(c)}
                            title={c.verificado_site ? "Verificado no site (clique para desmarcar)" : "Não verificado (clique para marcar)"}
                            className={`inline-flex items-center gap-1.5 text-xs transition-colors ${c.verificado_site ? "text-green-600" : "text-muted-foreground hover:text-foreground"}`}
                          >
                            <span className={`h-2.5 w-2.5 rounded-full border ${c.verificado_site ? "bg-green-600 border-green-600" : "border-muted-foreground bg-transparent"}`} />
                            {c.verificado_site ? "Verificado" : "Verificar"}
                          </button>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 justify-end">
                            <Button size="icon" variant="ghost" onClick={() => handleEdit(c)} title="Editar"><Pencil className="h-4 w-4" /></Button>
                            {c.status_pagamento_mes === "PENDENTE" ? (
                              <Button size="icon" variant="ghost" onClick={() => handleToggleStatus(c, "PAGO")} title="Marcar como pago" className="text-green-600"><CheckCircle className="h-4 w-4" /></Button>
                            ) : (
                              <Button size="icon" variant="ghost" onClick={() => handleToggleStatus(c, "PENDENTE")} title="Marcar como pendente" className="text-yellow-600"><Clock className="h-4 w-4" /></Button>
                            )}
                            <Button size="icon" variant="ghost" onClick={() => setDeletingId(c.id)} title="Excluir" className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Resumo por programa */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {PROGRAMAS.map(p => {
          const programaClubes = clubes.filter(c => c.programa_milhas === p);
          const total = programaClubes.reduce((s, c) => s + Number(c.valor_clube), 0);
          return (
            <Card key={p}>
              <CardContent className="pt-4 pb-3 px-4">
                <p className="text-xs text-muted-foreground">{p}</p>
                <p className="text-lg font-bold">{programaClubes.length} clubes</p>
                <p className="text-sm text-muted-foreground">{fmt(total)}/mês</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={o => { if (!o) { setIsFormOpen(false); setEditingId(null); } }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Clube" : "Novo Clube"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Usuário *</Label>
              <Input placeholder="Buscar usuário..." value={userSearch} onChange={e => setUserSearch(e.target.value)} className="mb-2" />
              <Select value={form.usuario_id} onValueChange={v => setForm(f => ({ ...f, usuario_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o usuário" /></SelectTrigger>
                <SelectContent>
                  {filteredUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.nome_completo || u.email || "Sem nome"}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Programa de Milhas *</Label>
              <Select value={form.programa_milhas} onValueChange={v => setForm(f => ({ ...f, programa_milhas: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o programa" /></SelectTrigger>
                <SelectContent>
                  {PROGRAMAS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Valor do Clube (R$)</Label>
                <Input 
                  type="text" 
                  inputMode="decimal"
                  value={form.valor_clube_text ?? (form.valor_clube === 0 && !editingId ? "" : String(form.valor_clube).replace(".", ","))} 
                  onChange={e => {
                    const raw = e.target.value.replace(/[^0-9.,]/g, "");
                    const normalized = raw.replace(",", ".");
                    const num = parseFloat(normalized);
                    setForm(f => ({ ...f, valor_clube_text: raw, valor_clube: isNaN(num) ? 0 : num }));
                  }}
                  placeholder="0,00"
                />
              </div>
              <div>
                <Label>Dia de Vencimento</Label>
                <Input
                  type="date"
                  value={form.data_vencimento}
                  onChange={e => {
                    const val = e.target.value;
                    const dia = val ? new Date(val + "T00:00:00").getDate() : form.dia_vencimento;
                    setForm(f => ({ ...f, data_vencimento: val, dia_vencimento: dia }));
                  }}
                  lang="pt-BR"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Nome do Cartão</Label>
                <Input
                  list="cartoes-cadastrados"
                  value={form.cartao_nome}
                  onChange={e => {
                    const val = e.target.value;
                    const match = cartoes.find(c => c.nome === val);
                    setForm(f => ({
                      ...f,
                      cartao_nome: val,
                      cartao_final: match?.final ? match.final : f.cartao_final,
                    }));
                  }}
                  placeholder="Selecione ou digite..."
                />
                <datalist id="cartoes-cadastrados">
                  {cartoes.map(c => (
                    <option key={c.id} value={c.nome}>{c.bandeira ? `${c.bandeira}` : ""}{c.final ? ` ****${c.final}` : ""}</option>
                  ))}
                </datalist>
              </div>
              <div>
                <Label>Final do Cartão</Label>
                <Input maxLength={4} value={form.cartao_final} onChange={e => setForm(f => ({ ...f, cartao_final: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Status do Pagamento</Label>
                <Select value={form.status_pagamento_mes} onValueChange={v => setForm(f => ({ ...f, status_pagamento_mes: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PAGO">PAGO</SelectItem>
                    <SelectItem value="PENDENTE">PENDENTE</SelectItem>
                    <SelectItem value="VENCIDO">VENCIDO</SelectItem>
                    <SelectItem value="SEM CLUBE">SEM CLUBE</SelectItem>
                    <SelectItem value="DESATIVADO">DESATIVADO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Data do Pagamento</Label>
                <Input 
                  type="date" 
                  value={form.data_pagamento} 
                  onChange={e => setForm(f => ({ ...f, data_pagamento: e.target.value }))}
                  lang="pt-BR"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Data do Próximo Pagamento</Label>
                <Input
                  type="date"
                  value={form.data_proximo_pagamento}
                  onChange={e => setForm(f => ({ ...f, data_proximo_pagamento: e.target.value }))}
                  lang="pt-BR"
                />
              </div>
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
            </div>
            <Button onClick={handleSave} className="w-full">{editingId ? "Salvar Alterações" : "Cadastrar Clube"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deletingId} onOpenChange={o => { if (!o) setDeletingId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir clube?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Cartões management */}
      <Dialog open={isCartoesOpen} onOpenChange={o => { if (!o) { setIsCartoesOpen(false); setEditingCartao(null); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Gerenciar Cartões</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="border rounded-md p-3 space-y-3">
              <p className="text-sm font-medium">{editingCartao ? "Editar Cartão" : "Novo Cartão"}</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Nome *</Label>
                  <Input value={cartaoForm.nome} onChange={e => setCartaoForm(f => ({ ...f, nome: e.target.value }))} placeholder="Ex: Itaucard Black" />
                </div>
                <div>
                  <Label className="text-xs">Bandeira</Label>
                  <Input value={cartaoForm.bandeira} onChange={e => setCartaoForm(f => ({ ...f, bandeira: e.target.value }))} placeholder="Visa, Master..." />
                </div>
                <div>
                  <Label className="text-xs">Final (4 dígitos)</Label>
                  <Input maxLength={4} value={cartaoForm.final} onChange={e => setCartaoForm(f => ({ ...f, final: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Observações</Label>
                  <Input value={cartaoForm.observacoes} onChange={e => setCartaoForm(f => ({ ...f, observacoes: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSaveCartao} size="sm">{editingCartao ? "Salvar" : "Cadastrar"}</Button>
                {editingCartao && (
                  <Button variant="outline" size="sm" onClick={() => { setEditingCartao(null); setCartaoForm({ nome: "", final: "", bandeira: "", observacoes: "" }); }}>
                    Cancelar
                  </Button>
                )}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Cartões cadastrados ({cartoes.length})</p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead>Bandeira</TableHead>
                    <TableHead>Final</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cartoes.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">Nenhum cartão cadastrado</TableCell></TableRow>
                  ) : cartoes.map((c, i) => (
                    <TableRow key={c.id}>
                      <TableCell className="text-muted-foreground font-mono text-sm">{i + 1}</TableCell>
                      <TableCell className="font-medium">{c.nome}</TableCell>
                      <TableCell>{c.bandeira || "-"}</TableCell>
                      <TableCell>{c.final ? `****${c.final}` : "-"}</TableCell>
                      <TableCell>
                        <div className="flex gap-1 justify-end">
                          <Button size="icon" variant="ghost" onClick={() => handleEditCartao(c)}><Pencil className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => handleDeleteCartao(c.id)} className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Sub-component for user details pages
export function UserClubesMilhas({ userId, userName }: { userId: string; userName: string }) {
  const [clubes, setClubes] = useState<ClubeMilhas[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchClubes = async () => {
    setIsLoading(true);
    const { data, error } = await supabase.from("clubes_milhas").select("*").eq("usuario_id", userId).order("dia_vencimento");
    if (!error) setClubes(data || []);
    setIsLoading(false);
  };

  useEffect(() => { fetchClubes(); }, [userId]);

  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  if (isLoading) return <p className="text-sm text-muted-foreground py-2">Carregando clubes...</p>;
  if (clubes.length === 0) return <p className="text-sm text-muted-foreground py-2">Nenhum clube vinculado.</p>;

  return (
    <div className="space-y-2">
      {clubes.map(c => {
        const sv = getStatusVisual(c.status_pagamento_mes, c.dia_vencimento);
        return (
          <div key={c.id} className="flex items-center justify-between border rounded-md p-3">
            <div className="flex gap-4 items-center">
              <span className="font-medium text-sm">{c.programa_milhas}</span>
              <span className="text-sm text-muted-foreground">{fmt(Number(c.valor_clube))}</span>
              <span className="text-sm text-muted-foreground">Dia {c.dia_vencimento}</span>
              {c.cartao_nome && <span className="text-sm text-muted-foreground"><CreditCard className="h-3 w-3 inline mr-1" />{c.cartao_nome} {c.cartao_final ? `****${c.cartao_final}` : ""}</span>}
            </div>
            <Badge variant={sv.color} className="gap-1">{sv.icon} {sv.label}</Badge>
          </div>
        );
      })}
    </div>
  );
}
