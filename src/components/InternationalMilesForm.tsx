import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { InternationalMiles } from "@/types";
import { ExcelPasteInternationalEntry } from "./ExcelPasteInternationalEntry";
import { ExcelPasteInternationalExit } from "./ExcelPasteInternationalExit";
import { DatePicker } from "@/components/ui/date-picker";
import { SellerSelect } from "./SellerSelect";
import { InstallmentPurchaseFields, InstallmentPurchaseValue, computeFinalPaid } from "./InstallmentPurchaseFields";

// Schema para entradas
const entrySchema = z.object({
  airline: z.enum(['tap', 'iberia', 'advantage', 'copaairlines', 'flyingblue', 'qatar']),
  transaction_date: z.date(),
  source: z.string().min(1, "Origem é obrigatória"),
  cost_reais: z.number().min(0, "Custo deve ser zero ou positivo"),
  quantity_acquired: z.number().int().positive("Quantidade deve ser positiva"),
  bonus_percentage: z.number().min(0).max(100).default(0),
});

// Schema para saídas
const exitSchema = z.object({
  airline: z.enum(['tap', 'iberia', 'advantage', 'copaairlines', 'flyingblue', 'qatar']),
  transaction_date: z.date(),
  origin: z.string().min(1, "Origem é obrigatória"),
  sale_cpm: z.number().positive("CPM de venda deve ser positivo"),
  cost_cpm: z.number().positive("CPM de custo deve ser positivo"),
  quantity_used: z.number().int().positive("Quantidade deve ser positiva"),
  boarding_fee: z.number().min(0).default(0),
  passenger: z.number().int().positive("Número do passageiro deve ser positivo"),
  seller_id: z.string().nullable().optional(),
});

interface InternationalMilesFormProps {
  userId: string;
  airline: 'tap' | 'iberia' | 'advantage' | 'copaairlines' | 'flyingblue' | 'qatar';
  type: 'entry' | 'exit';
  editingTransaction?: InternationalMiles;
  onSuccess: () => void;
  onCancel: () => void;
  currentStock: {
    quantity: number;
    total_cost: number;
    average_cpm: number;
  };
}

export function InternationalMilesForm({
  userId,
  airline,
  type,
  editingTransaction,
  onSuccess,
  onCancel,
  currentStock
}: InternationalMilesFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transactionType, setTransactionType] = useState<'entry' | 'exit'>(type);
  const [installment, setInstallment] = useState<InstallmentPurchaseValue>(() => {
    const et: any = editingTransaction;
    return {
      enabled: !!et?.is_installment_purchase,
      card: et?.card_used || "",
      installments: et?.installments_count ? String(et.installments_count) : "",
      originalAmount: et?.original_purchase_amount != null ? String(et.original_purchase_amount) : "",
      discount: et?.installment_anticipation_discount != null ? String(et.installment_anticipation_discount) : "",
    };
  });

  const schema = transactionType === 'entry' ? entrySchema : exitSchema;
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: editingTransaction ? {
      airline: editingTransaction.airline,
      transaction_date: new Date(editingTransaction.transaction_date),
      ...(type === 'entry' && editingTransaction.transaction_type === 'entry' ? {
        source: editingTransaction.source,
        cost_reais: editingTransaction.cost_reais,
        quantity_acquired: editingTransaction.quantity_acquired,
        bonus_percentage: editingTransaction.bonus_percentage,
      } : {}),
      ...(type === 'exit' && editingTransaction.transaction_type === 'exit' ? {
        origin: editingTransaction.origin,
        sale_cpm: editingTransaction.sale_cpm || 0,
        cost_cpm: editingTransaction.cost_cpm || 0,
        quantity_used: editingTransaction.quantity_used,
        boarding_fee: editingTransaction.boarding_fee,
        passenger: editingTransaction.passenger ? Number(editingTransaction.passenger) : 1,
        seller_id: (editingTransaction as any).seller_id ?? null,
      } : {}),
    } : {
      airline,
      transaction_date: new Date(),
      bonus_percentage: 0,
      boarding_fee: 0,
      sale_cpm: currentStock?.average_cpm || 0,
      cost_cpm: currentStock?.average_cpm || 0,
      passenger: 1,
      seller_id: null,
    }
  });

  // Clear errors when transactionType changes
  useEffect(() => {
    form.clearErrors();
  }, [transactionType]);

  // Sync cost_reais to final paid amount when installment is enabled
  useEffect(() => {
    if (transactionType === 'entry' && installment.enabled) {
      form.setValue('cost_reais' as any, computeFinalPaid(installment));
    }
  }, [installment, transactionType]);

  // Watch form values for calculations
  const watchedValues = form.watch();
  const sale_cpm = 'sale_cpm' in watchedValues ? watchedValues.sale_cpm : 0;
  const cost_cpm = 'cost_cpm' in watchedValues ? watchedValues.cost_cpm : 0;
  const quantity_used = 'quantity_used' in watchedValues ? watchedValues.quantity_used : 0;

  // Calculate values automatically
  const sale_value = sale_cpm && quantity_used ? (sale_cpm * quantity_used * 0.001) : 0;
  const cost_value = cost_cpm && quantity_used ? (cost_cpm * quantity_used * 0.001) : 0;
  const net_profit = sale_value - cost_value;

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      let payload: any = {
        user_id: userId,
        airline: data.airline,
        transaction_type: transactionType,
        transaction_date: data.transaction_date.toISOString().split('T')[0],
      };

      if (transactionType === 'entry') {
        const effectiveCost = installment.enabled ? computeFinalPaid(installment) : data.cost_reais;
        const quantity_with_bonus = data.quantity_acquired * (1 + data.bonus_percentage / 100);
        const individual_cpm = (effectiveCost / data.quantity_acquired) * 1000;

        payload = {
          ...payload,
          source: data.source,
          cost_reais: effectiveCost,
          quantity_acquired: data.quantity_acquired,
          bonus_percentage: data.bonus_percentage,
          quantity_with_bonus,
          individual_cpm,
          is_installment_purchase: installment.enabled,
          card_used: installment.enabled ? (installment.card || null) : null,
          installments_count: installment.enabled && installment.installments ? parseInt(installment.installments) : null,
          original_purchase_amount: installment.enabled
            ? parseFloat((installment.originalAmount || "0").replace(/\./g, "").replace(",", ".")) || 0
            : null,
          installment_anticipation_discount: installment.enabled
            ? parseFloat((installment.discount || "0").replace(/\./g, "").replace(",", ".")) || 0
            : 0,
          final_paid_amount: installment.enabled ? computeFinalPaid(installment) : null,
        };
      } else {
        // Exit transaction calculations
        const calculated_sale_value = sale_value;
        const calculated_cost_value = cost_value;
        const calculated_net_profit = net_profit;

        payload = {
          ...payload,
          origin: data.origin,
          sale_value: calculated_sale_value,
          cost_value: calculated_cost_value,
          quantity_used: data.quantity_used,
          sale_cpm: data.sale_cpm,
          cost_cpm: data.cost_cpm,
          exit_cost: calculated_cost_value,
          boarding_fee: data.boarding_fee,
          passenger: data.passenger.toString(),
          net_profit: calculated_net_profit,
          seller_id: data.seller_id || null,
        };
      }

      if (editingTransaction) {
        const { error } = await supabase
          .from("international_miles")
          .update(payload)
          .eq("id", editingTransaction.id);

        if (error) throw error;
        toast.success("Transação atualizada com sucesso!");
      } else {
        const { error } = await supabase
          .from("international_miles")
          .insert([payload]);

        if (error) throw error;
        toast.success("Transação adicionada com sucesso!");
      }

      onSuccess();
    } catch (error) {
      console.error("Erro ao salvar transação:", error);
      toast.error("Erro ao salvar transação");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Se estiver editando, mostrar apenas o formulário normal
  if (editingTransaction) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Editar Transação</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit, (errors) => {
              console.error("Erros de validação:", errors);
              toast.error("Preencha todos os campos obrigatórios corretamente");
            })} className="space-y-4">
            {/* ... keep existing code (form fields) */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="transaction_date">Data</Label>
                <DatePicker
                  date={form.watch("transaction_date")}
                  onSelect={(date) => form.setValue("transaction_date", date || new Date())}
                  placeholder="DD/MM/AAAA"
                />
              </div>

              <div>
                <Label htmlFor="airline">Companhia Aérea</Label>
                <Select value={form.watch("airline")} onValueChange={(value: any) => form.setValue("airline", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar companhia" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tap">TAP</SelectItem>
                    <SelectItem value="iberia">Iberia</SelectItem>
                    <SelectItem value="advantage">Advantage</SelectItem>
                    <SelectItem value="copaairlines">Copa Airlines</SelectItem>
                    <SelectItem value="flyingblue">Flying Blue</SelectItem>
                    <SelectItem value="qatar">Qatar</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="transaction_type">Tipo</Label>
                <Select 
                  value={transactionType} 
                  onValueChange={(value: 'entry' | 'exit') => setTransactionType(value)}
                  disabled={!!editingTransaction}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entry">Entrada</SelectItem>
                    <SelectItem value="exit">Saída</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {transactionType === 'entry' ? (
              <>
                <div>
                  <Label htmlFor="source">Origem</Label>
                  <Input
                    {...form.register("source")}
                    placeholder="Ex: Compra direta, transferência..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="cost_reais">Custo (R$)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...form.register("cost_reais", { valueAsNumber: true })}
                      placeholder="0.00"
                      readOnly={installment.enabled}
                      className={installment.enabled ? "bg-muted" : undefined}
                    />
                  </div>

                  <div>
                    <Label htmlFor="quantity_acquired">Quantidade</Label>
                    <Input
                      type="number"
                      {...form.register("quantity_acquired", { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>
                </div>

                <InstallmentPurchaseFields value={installment} onChange={setInstallment} />

                <div>
                  <Label htmlFor="bonus_percentage">Bonus (%)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    {...form.register("bonus_percentage", { valueAsNumber: true })}
                    placeholder="0"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Quantidade com bônus</Label>
                    <Input
                      value={(form.watch("quantity_acquired") || 0) * (1 + (form.watch("bonus_percentage") || 0) / 100)}
                      disabled
                    />
                  </div>

                  <div>
                    <Label>CPM Individual</Label>
                    <Input
                      value={`R$ ${(((form.watch("cost_reais") || 0) / (form.watch("quantity_acquired") || 1)) * 1000).toFixed(2)}`}
                      disabled
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="origin">Origem</Label>
                  <Input
                    {...form.register("origin")}
                    placeholder="Ex: Venda, transferência..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="sale_cpm">CPM de Venda (R$)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...form.register("sale_cpm", { valueAsNumber: true })}
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <Label htmlFor="cost_cpm">CPM de Custo (R$)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...form.register("cost_cpm", { valueAsNumber: true })}
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="quantity_used">Quantidade utilizada</Label>
                    <Input
                      type="number"
                      {...form.register("quantity_used", { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <Label htmlFor="passenger">Passageiro (Número)</Label>
                    <Input
                      type="number"
                      {...form.register("passenger", { valueAsNumber: true })}
                      placeholder="1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="boarding_fee">Taxa de embarque (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    {...form.register("boarding_fee", { valueAsNumber: true })}
                    placeholder="0.00"
                  />
                </div>

                <SellerSelect
                  value={(form.watch("seller_id") as string | null) ?? null}
                  onChange={(val) => form.setValue("seller_id", val)}
                />

                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label>Valor de Venda</Label>
                    <Input
                      value={`R$ ${sale_value.toFixed(2)}`}
                      disabled
                    />
                  </div>

                  <div>
                    <Label>Valor de Custo</Label>
                    <Input
                      value={`R$ ${cost_value.toFixed(2)}`}
                      disabled
                    />
                  </div>

                  <div>
                    <Label>Lucro</Label>
                    <Input
                      value={`R$ ${net_profit.toFixed(2)}`}
                      disabled
                      className={net_profit >= 0 ? "text-green-600" : "text-red-600"}
                    />
                  </div>

                  <div>
                    <Label>Total (com taxa)</Label>
                    <Input
                      value={`R$ ${(net_profit - (form.watch("boarding_fee") || 0)).toFixed(2)}`}
                      disabled
                      className={(net_profit - (form.watch("boarding_fee") || 0)) >= 0 ? "text-green-600" : "text-red-600"}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="flex gap-2 pt-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Salvando..." : "Salvar"}
              </Button>
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  }

  // Ao adicionar nova transação, mostrar tabs com opções
  return (
    <Tabs defaultValue="manual" className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="manual">Manual</TabsTrigger>
        <TabsTrigger value="paste-entry">Colar Entrada</TabsTrigger>
        <TabsTrigger value="paste-exit">Colar Saída</TabsTrigger>
      </TabsList>

      <TabsContent value="manual">
        <Card>
          <CardHeader>
            <CardTitle>Adicionar Transação</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit, (errors) => {
                console.error("Erros de validação:", errors);
                toast.error("Preencha todos os campos obrigatórios corretamente");
              })} className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="transaction_date">Data</Label>
                  <DatePicker
                    date={form.watch("transaction_date")}
                    onSelect={(date) => form.setValue("transaction_date", date || new Date())}
                    placeholder="DD/MM/AAAA"
                  />
                </div>

                <div>
                  <Label htmlFor="airline">Companhia Aérea</Label>
                  <Select value={form.watch("airline")} onValueChange={(value: any) => form.setValue("airline", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar companhia" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tap">TAP</SelectItem>
                      <SelectItem value="iberia">Iberia</SelectItem>
                      <SelectItem value="advantage">Advantage</SelectItem>
                      <SelectItem value="copaairlines">Copa Airlines</SelectItem>
                      <SelectItem value="flyingblue">Flying Blue</SelectItem>
                      <SelectItem value="qatar">Qatar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="transaction_type">Tipo</Label>
                  <Select 
                    value={transactionType} 
                    onValueChange={(value: 'entry' | 'exit') => setTransactionType(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="entry">Entrada</SelectItem>
                      <SelectItem value="exit">Saída</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {transactionType === 'entry' ? (
                <>
                  <div>
                    <Label htmlFor="source">Origem</Label>
                    <Input
                      {...form.register("source")}
                      placeholder="Ex: Compra direta, transferência..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="cost_reais">Custo (R$)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        {...form.register("cost_reais", { valueAsNumber: true })}
                        placeholder="0.00"
                        readOnly={installment.enabled}
                        className={installment.enabled ? "bg-muted" : undefined}
                      />
                    </div>

                    <div>
                      <Label htmlFor="quantity_acquired">Quantidade</Label>
                      <Input
                        type="number"
                        {...form.register("quantity_acquired", { valueAsNumber: true })}
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <InstallmentPurchaseFields value={installment} onChange={setInstallment} />

                  <div>
                    <Label htmlFor="bonus_percentage">Bonus (%)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      {...form.register("bonus_percentage", { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Quantidade com bônus</Label>
                      <Input
                        value={(form.watch("quantity_acquired") || 0) * (1 + (form.watch("bonus_percentage") || 0) / 100)}
                        disabled
                      />
                    </div>

                    <div>
                      <Label>CPM Individual</Label>
                      <Input
                        value={`R$ ${(((form.watch("cost_reais") || 0) / (form.watch("quantity_acquired") || 1)) * 1000).toFixed(2)}`}
                        disabled
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <Label htmlFor="origin">Origem</Label>
                    <Input
                      {...form.register("origin")}
                      placeholder="Ex: Venda, transferência..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="sale_cpm">CPM de Venda (R$)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        {...form.register("sale_cpm", { valueAsNumber: true })}
                        placeholder="0.00"
                      />
                    </div>

                    <div>
                      <Label htmlFor="cost_cpm">CPM de Custo (R$)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        {...form.register("cost_cpm", { valueAsNumber: true })}
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="quantity_used">Quantidade utilizada</Label>
                      <Input
                        type="number"
                        {...form.register("quantity_used", { valueAsNumber: true })}
                        placeholder="0"
                      />
                    </div>

                    <div>
                      <Label htmlFor="passenger">Passageiro (Número)</Label>
                      <Input
                        type="number"
                        {...form.register("passenger", { valueAsNumber: true })}
                        placeholder="1"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="boarding_fee">Taxa de embarque (R$)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...form.register("boarding_fee", { valueAsNumber: true })}
                      placeholder="0.00"
                    />
                  </div>

                  <SellerSelect
                    value={(form.watch("seller_id") as string | null) ?? null}
                    onChange={(val) => form.setValue("seller_id", val)}
                  />

                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <Label>Valor de Venda</Label>
                      <Input
                        value={`R$ ${sale_value.toFixed(2)}`}
                        disabled
                      />
                    </div>

                    <div>
                      <Label>Valor de Custo</Label>
                      <Input
                        value={`R$ ${cost_value.toFixed(2)}`}
                        disabled
                      />
                    </div>

                    <div>
                      <Label>Lucro</Label>
                      <Input
                        value={`R$ ${net_profit.toFixed(2)}`}
                        disabled
                        className={net_profit >= 0 ? "text-green-600" : "text-red-600"}
                      />
                    </div>

                    <div>
                      <Label>Total (com taxa)</Label>
                      <Input
                        value={`R$ ${(net_profit - (form.watch("boarding_fee") || 0)).toFixed(2)}`}
                        disabled
                        className={(net_profit - (form.watch("boarding_fee") || 0)) >= 0 ? "text-green-600" : "text-red-600"}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Salvando..." : "Salvar"}
                </Button>
                <Button type="button" variant="outline" onClick={onCancel}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="paste-entry">
        <ExcelPasteInternationalEntry
          userId={userId}
          onImportComplete={onSuccess}
        />
      </TabsContent>

      <TabsContent value="paste-exit">
        <ExcelPasteInternationalExit
          userId={userId}
          onImportComplete={onSuccess}
        />
      </TabsContent>
    </Tabs>
  );
}