import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { format, addMonths, parseISO, isBefore } from "date-fns";
import { ArrowLeft, Pencil, Trash2, Plus, CheckCircle2 } from "lucide-react";

interface Person {
  id: string;
  person_name: string;
  pix_key: string | null;
  pix_key_type: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
}

interface RentedAccount {
  id: string;
  person_id: string | null;
  person_name: string;
  program: string;
  contract_start_date: string;
  contract_end_date: string | null;
  contract_duration_months: number | null;
  monthly_value: number;
  total_value: number;
  contract_status: string;
  payment_type: string;
  pix_key: string | null;
  pix_key_type: string | null;
}

interface Payment {
  id: string;
  rented_account_id: string;
  reference_month: string | null;
  due_date: string;
  amount: number;
  payment_status: string;
  payment_date: string | null;
}

const PROGRAMS = ["Livelo", "Esfera", "LATAM", "Smiles", "Azul", "TAP", "Iberia", "Copa", "British", "Qatar", "Flying Blue", "All Accor", "Outro"];
const PIX_TYPES = ["CPF", "E-mail", "Telefone", "Aleatória"];

export function RentedAccounts() {
  const { toast } = useToast();
  const [people, setPeople] = useState<Person[]>([]);
  const [accounts, setAccounts] = useState<RentedAccount[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);

  // Person dialog
  const [personDialog, setPersonDialog] = useState(false);
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [personForm, setPersonForm] = useState({ person_name: "", pix_key: "", pix_key_type: "CPF", phone: "", email: "", notes: "" });

  // Account dialog
  const [accountDialog, setAccountDialog] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [accountForm, setAccountForm] = useState({
    program: "Livelo",
    contract_start_date: format(new Date(), "yyyy-MM-dd"),
    contract_duration_months: 12,
    monthly_value: 0,
  });

  const loadData = async () => {
    setLoading(true);
    const [{ data: pp }, { data: a }, { data: p }] = await Promise.all([
      supabase.from("rented_people" as any).select("*").order("person_name"),
      supabase.from("rented_accounts").select("*").order("created_at", { ascending: false }),
      supabase.from("rented_account_payments").select("*").order("due_date"),
    ]);
    setPeople((pp as any) || []);
    setAccounts((a as any) || []);
    setPayments((p as any) || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const today = new Date();

  // ----- Person handlers -----
  const openNewPerson = () => {
    setEditingPersonId(null);
    setPersonForm({ person_name: "", pix_key: "", pix_key_type: "CPF", phone: "", email: "", notes: "" });
    setPersonDialog(true);
  };

  const openEditPerson = (p: Person) => {
    setEditingPersonId(p.id);
    setPersonForm({
      person_name: p.person_name,
      pix_key: p.pix_key || "",
      pix_key_type: p.pix_key_type || "CPF",
      phone: p.phone || "",
      email: p.email || "",
      notes: p.notes || "",
    });
    setPersonDialog(true);
  };

  const savePerson = async () => {
    if (!personForm.person_name) {
      toast({ title: "Informe o nome", variant: "destructive" });
      return;
    }
    const payload = { ...personForm };
    if (editingPersonId) {
      const { error } = await supabase.from("rented_people" as any).update(payload).eq("id", editingPersonId);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
    } else {
      const { error } = await supabase.from("rented_people" as any).insert(payload);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
    }
    toast({ title: "Salvo" });
    setPersonDialog(false);
    loadData();
  };

  const deletePerson = async (id: string) => {
    if (!confirm("Excluir esta pessoa e todas as contas/pagamentos?")) return;
    // Delete linked accounts (cascade pagamentos via FK won't trigger since payments have no FK; cleanup manually)
    const personAccs = accounts.filter(a => a.person_id === id);
    for (const acc of personAccs) {
      await supabase.from("rented_account_payments").delete().eq("rented_account_id", acc.id);
    }
    await supabase.from("rented_accounts").delete().eq("person_id", id);
    const { error } = await supabase.from("rented_people" as any).delete().eq("id", id);
    if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Excluído" });
    loadData();
  };

  // ----- Account handlers -----
  const openNewAccount = () => {
    setEditingAccountId(null);
    setAccountForm({
      program: "Livelo",
      contract_start_date: format(new Date(), "yyyy-MM-dd"),
      contract_duration_months: 12,
      monthly_value: 0,
    });
    setAccountDialog(true);
  };

  const openEditAccount = (a: RentedAccount) => {
    setEditingAccountId(a.id);
    setAccountForm({
      program: a.program,
      contract_start_date: a.contract_start_date,
      contract_duration_months: a.contract_duration_months || 12,
      monthly_value: Number(a.monthly_value) || 0,
    });
    setAccountDialog(true);
  };

  const generatePayments = async (accountId: string, data: typeof accountForm) => {
    await supabase.from("rented_account_payments").delete().eq("rented_account_id", accountId);
    const start = parseISO(data.contract_start_date);
    const rows: any[] = [];
    for (let i = 0; i < data.contract_duration_months; i++) {
      const d = addMonths(start, i);
      rows.push({
        rented_account_id: accountId,
        reference_month: format(d, "MM/yyyy"),
        due_date: format(d, "yyyy-MM-dd"),
        amount: Number(data.monthly_value) || 0,
        payment_status: "pendente",
      });
    }
    if (rows.length) await supabase.from("rented_account_payments").insert(rows);
  };

  const saveAccount = async () => {
    if (!selectedPersonId) return;
    const person = people.find(p => p.id === selectedPersonId);
    if (!person) return;
    const months = Number(accountForm.contract_duration_months) || 12;
    const monthly = Number(accountForm.monthly_value) || 0;
    const payload: any = {
      person_id: selectedPersonId,
      person_name: person.person_name,
      program: accountForm.program,
      contract_start_date: accountForm.contract_start_date,
      contract_end_date: format(addMonths(parseISO(accountForm.contract_start_date), months), "yyyy-MM-dd"),
      contract_duration_months: months,
      monthly_value: monthly,
      total_value: monthly * months,
      payment_type: "mensal",
      contract_status: "ativo",
      pix_key: person.pix_key,
      pix_key_type: person.pix_key_type,
    };
    let id = editingAccountId;
    if (editingAccountId) {
      const { error } = await supabase.from("rented_accounts").update(payload).eq("id", editingAccountId);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
    } else {
      const { data, error } = await supabase.from("rented_accounts").insert(payload).select().single();
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
      id = (data as any).id;
    }
    if (id) await generatePayments(id, { ...accountForm, contract_duration_months: months, monthly_value: monthly });
    toast({ title: "Conta salva" });
    setAccountDialog(false);
    loadData();
  };

  const deleteAccount = async (id: string) => {
    if (!confirm("Excluir esta conta e seus pagamentos?")) return;
    await supabase.from("rented_account_payments").delete().eq("rented_account_id", id);
    const { error } = await supabase.from("rented_accounts").delete().eq("id", id);
    if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Excluída" });
    loadData();
  };

  const togglePayment = async (p: Payment) => {
    const newStatus = p.payment_status === "pago" ? "pendente" : "pago";
    const { error } = await supabase.from("rented_account_payments").update({
      payment_status: newStatus,
      payment_date: newStatus === "pago" ? format(new Date(), "yyyy-MM-dd") : null,
    }).eq("id", p.id);
    if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
    loadData();
  };

  const updatePaymentValue = async (id: string, amount: number) => {
    await supabase.from("rented_account_payments").update({ amount }).eq("id", id);
    loadData();
  };

  // ----- Derived data -----
  const accountsByPerson = (pid: string) => accounts.filter(a => a.person_id === pid);
  const paymentsByAccount = (aid: string) => payments.filter(p => p.rented_account_id === aid);

  const personSummary = (pid: string) => {
    const accs = accountsByPerson(pid);
    const allPays = accs.flatMap(a => paymentsByAccount(a.id));
    const total = allPays.length;
    const pagos = allPays.filter(p => p.payment_status === "pago").length;
    const valorTotal = allPays.reduce((s, p) => s + Number(p.amount), 0);
    const valorPago = allPays.filter(p => p.payment_status === "pago").reduce((s, p) => s + Number(p.amount), 0);
    const progress = total ? (pagos / total) * 100 : 0;
    return { contas: accs.length, total, pagos, progress, valorTotal, valorPago };
  };

  const selectedPerson = people.find(p => p.id === selectedPersonId) || null;

  // ============ RENDER ============

  if (selectedPerson) {
    const accs = accountsByPerson(selectedPerson.id);
    const sum = personSummary(selectedPerson.id);

    return (
      <div className="w-full space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setSelectedPersonId(null)}>
              <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
            </Button>
            <div>
              <h2 className="text-2xl font-bold">{selectedPerson.person_name}</h2>
              <p className="text-sm text-muted-foreground">
                {selectedPerson.pix_key_type}: {selectedPerson.pix_key || "—"}
                {selectedPerson.phone && ` • ${selectedPerson.phone}`}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => openEditPerson(selectedPerson)}>
              <Pencil className="w-4 h-4 mr-1" /> Editar pessoa
            </Button>
            <Button onClick={openNewAccount}>
              <Plus className="w-4 h-4 mr-1" /> Nova conta
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Progresso geral de pagamentos</span>
              <span className="text-sm text-muted-foreground">
                {sum.pagos}/{sum.total} parcelas • R$ {sum.valorPago.toFixed(2)} de R$ {sum.valorTotal.toFixed(2)}
              </span>
            </div>
            <Progress value={sum.progress} className="h-3" />
          </CardContent>
        </Card>

        {accs.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">Nenhuma conta cadastrada para esta pessoa.</CardContent></Card>
        ) : accs.map(acc => {
          const pays = paymentsByAccount(acc.id);
          const pagos = pays.filter(p => p.payment_status === "pago").length;
          const prog = pays.length ? (pagos / pays.length) * 100 : 0;
          return (
            <Card key={acc.id}>
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-lg">
                      {acc.program}
                      <Badge variant="outline" className="ml-2">{acc.contract_status}</Badge>
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {format(parseISO(acc.contract_start_date), "dd/MM/yyyy")} →{" "}
                      {acc.contract_end_date ? format(parseISO(acc.contract_end_date), "dd/MM/yyyy") : "—"} •{" "}
                      {acc.contract_duration_months} meses • R$ {Number(acc.monthly_value).toFixed(2)}/mês
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => openEditAccount(acc)}><Pencil className="w-4 h-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteAccount(acc.id)}><Trash2 className="w-4 h-4 text-red-600" /></Button>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-muted-foreground">{pagos} de {pays.length} pagos</span>
                    <span className="text-xs font-medium">{prog.toFixed(0)}%</span>
                  </div>
                  <Progress value={prog} className="h-2" />
                </div>
              </CardHeader>
              <CardContent padding="none">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mês</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Pago em</TableHead>
                      <TableHead className="text-right">Ação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pays.map(p => {
                      const overdue = p.payment_status !== "pago" && isBefore(parseISO(p.due_date), today);
                      return (
                        <TableRow key={p.id}>
                          <TableCell>{p.reference_month}</TableCell>
                          <TableCell>{format(parseISO(p.due_date), "dd/MM/yyyy")}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              step="0.01"
                              defaultValue={Number(p.amount)}
                              onBlur={e => updatePaymentValue(p.id, Number(e.target.value))}
                              className="h-8 w-28"
                            />
                          </TableCell>
                          <TableCell>
                            {p.payment_status === "pago" ? (
                              <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">Pago</Badge>
                            ) : overdue ? (
                              <Badge className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">Atrasado</Badge>
                            ) : (
                              <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300">Pendente</Badge>
                            )}
                          </TableCell>
                          <TableCell>{p.payment_date ? format(parseISO(p.payment_date), "dd/MM/yyyy") : "—"}</TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" variant={p.payment_status === "pago" ? "outline" : "default"} onClick={() => togglePayment(p)}>
                              {p.payment_status === "pago" ? "Reabrir" : (<><CheckCircle2 className="w-4 h-4 mr-1" />Marcar pago</>)}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })}

        {/* Account Dialog */}
        <Dialog open={accountDialog} onOpenChange={setAccountDialog}>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingAccountId ? "Editar" : "Nova"} Conta</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Programa</Label>
                <Select value={accountForm.program} onValueChange={v => setAccountForm({ ...accountForm, program: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PROGRAMS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Início do contrato</Label>
                <Input type="date" value={accountForm.contract_start_date} onChange={e => setAccountForm({ ...accountForm, contract_start_date: e.target.value })} />
              </div>
              <div>
                <Label>Tempo (meses)</Label>
                <Input type="number" value={accountForm.contract_duration_months} onChange={e => setAccountForm({ ...accountForm, contract_duration_months: Number(e.target.value) })} />
              </div>
              <div className="col-span-2">
                <Label>Valor por mês (R$)</Label>
                <Input type="number" step="0.01" value={accountForm.monthly_value} onChange={e => setAccountForm({ ...accountForm, monthly_value: Number(e.target.value) })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAccountDialog(false)}>Cancelar</Button>
              <Button onClick={saveAccount}>Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Person edit dialog (also reachable here) */}
        <Dialog open={personDialog} onOpenChange={setPersonDialog}>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingPersonId ? "Editar" : "Nova"} Pessoa</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Nome *</Label><Input value={personForm.person_name} onChange={e => setPersonForm({ ...personForm, person_name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tipo Chave Pix</Label>
                  <Select value={personForm.pix_key_type} onValueChange={v => setPersonForm({ ...personForm, pix_key_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PIX_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Chave Pix</Label><Input value={personForm.pix_key} onChange={e => setPersonForm({ ...personForm, pix_key: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Telefone</Label><Input value={personForm.phone} onChange={e => setPersonForm({ ...personForm, phone: e.target.value })} /></div>
                <div><Label>E-mail</Label><Input value={personForm.email} onChange={e => setPersonForm({ ...personForm, email: e.target.value })} /></div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPersonDialog(false)}>Cancelar</Button>
              <Button onClick={savePerson}>Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ============ LIST VIEW ============
  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Contas Alugadas</h2>
        <Button onClick={openNewPerson}><Plus className="w-4 h-4 mr-1" /> Nova Pessoa</Button>
      </div>

      <Card>
        <CardContent padding="none">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Chave Pix</TableHead>
                <TableHead>Contas</TableHead>
                <TableHead>Progresso</TableHead>
                <TableHead>Pago / Total</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8">Carregando...</TableCell></TableRow>
              ) : people.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Nenhuma pessoa cadastrada.</TableCell></TableRow>
              ) : people.map(p => {
                const s = personSummary(p.id);
                return (
                  <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedPersonId(p.id)}>
                    <TableCell className="font-medium">{p.person_name}</TableCell>
                    <TableCell className="text-xs">{p.pix_key_type}: {p.pix_key || "—"}</TableCell>
                    <TableCell>{s.contas}</TableCell>
                    <TableCell className="w-48">
                      <Progress value={s.progress} className="h-2" />
                    </TableCell>
                    <TableCell>R$ {s.valorPago.toFixed(2)} / R$ {s.valorTotal.toFixed(2)}</TableCell>
                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                      <Button size="sm" variant="ghost" onClick={() => openEditPerson(p)}><Pencil className="w-4 h-4" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => deletePerson(p.id)}><Trash2 className="w-4 h-4 text-red-600" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Person dialog */}
      <Dialog open={personDialog} onOpenChange={setPersonDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingPersonId ? "Editar" : "Nova"} Pessoa</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Nome *</Label><Input value={personForm.person_name} onChange={e => setPersonForm({ ...personForm, person_name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Tipo Chave Pix</Label>
                <Select value={personForm.pix_key_type} onValueChange={v => setPersonForm({ ...personForm, pix_key_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PIX_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Chave Pix</Label><Input value={personForm.pix_key} onChange={e => setPersonForm({ ...personForm, pix_key: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Telefone</Label><Input value={personForm.phone} onChange={e => setPersonForm({ ...personForm, phone: e.target.value })} /></div>
              <div><Label>E-mail</Label><Input value={personForm.email} onChange={e => setPersonForm({ ...personForm, email: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPersonDialog(false)}>Cancelar</Button>
            <Button onClick={savePerson}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default RentedAccounts;