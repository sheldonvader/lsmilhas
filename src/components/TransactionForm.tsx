import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Transaction } from "@/types";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { ExcelPasteIncome } from "./ExcelPasteIncome";
import { ExcelPasteExpense } from "./ExcelPasteExpense";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { DatePicker } from "./ui/date-picker";
import { SellerSelect } from "./SellerSelect";
import { KNOWN_POINT_PROGRAMS } from "./PointProgramsManager";
import { InstallmentPurchaseFields, InstallmentPurchaseValue, computeFinalPaid } from "./InstallmentPurchaseFields";

interface TransactionFormProps {
  userId: string;
  onTransactionAdded: () => void;
  editingTransaction?: Transaction;
  onCancel?: () => void;
  initialTransactionType?: "income" | "expense";
  defaultCpm?: number;
  /** Lista de programas (keys) para popular o seletor "Conta". Opcional. */
  availablePrograms?: string[];
  /** Programa padrão ao criar nova transação. Opcional. */
  defaultAccount?: string;
}

export function TransactionForm({ 
  userId, 
  onTransactionAdded, 
  editingTransaction, 
  onCancel,
  initialTransactionType,
  defaultCpm,
  availablePrograms,
  defaultAccount,
}: TransactionFormProps) {
  const [transactionType, setTransactionType] = useState<"income" | "expense">(
    editingTransaction?.transaction_type || initialTransactionType || "income"
  );
  const [transactionDate, setTransactionDate] = useState<Date | null>(
    editingTransaction?.transaction_date 
      ? new Date(editingTransaction.transaction_date + 'T00:00:00') 
      : new Date()
  );
  const [sourceDestination, setSourceDestination] = useState(
    editingTransaction?.source_destination || (transactionType === "expense" ? "venda" : "")
  );
  const [amount, setAmount] = useState(
    editingTransaction?.amount?.toString() || ""
  );
  const [quantity, setQuantity] = useState(
    editingTransaction?.base_quantity?.toString() || editingTransaction?.quantity?.toString() || ""
  );
  const [cpm, setCpm] = useState(
    editingTransaction?.cpm?.toString() || 
    (transactionType === "expense" && defaultCpm ? defaultCpm.toFixed(2) : (transactionType === "expense" ? "0.00" : ""))
  );
  const [account, setAccount] = useState<string>(
    editingTransaction?.account || defaultAccount || (availablePrograms && availablePrograms[0]) || 'livelo'
  );
  const [bonus, setBonus] = useState(
    editingTransaction?.bonus ? (editingTransaction.bonus * 100).toString() : "0"
  );
  const [txemb, setTxemb] = useState(
    editingTransaction?.txemb?.toString() || "0.00"
  );
  const [pax, setPax] = useState(
    editingTransaction?.pax?.toString() || "1"
  );
  const [cpmCusto, setCpmCusto] = useState(
    editingTransaction?.cpm_custo?.toString() || (defaultCpm ? defaultCpm.toFixed(2) : "0.00")
  );
  const [observation, setObservation] = useState(
    editingTransaction?.observation || ""
  );
  const [sellerId, setSellerId] = useState<string | null>(
    (editingTransaction as any)?.seller_id || null
  );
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
  const [autoDescription, setAutoDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  // Tipo do destino para saídas de Livelo/Esfera (controla o Select sem depender do texto digitado)
  const [destinoTipo, setDestinoTipo] = useState<"latam" | "smiles" | "azul" | "outros">(() => {
    const v = (editingTransaction?.source_destination || "").trim().toLowerCase();
    if (v.startsWith("latam")) return "latam";
    if (v.startsWith("smiles")) return "smiles";
    if (v.startsWith("azul")) return "azul";
    return "outros";
  });
  // Texto livre quando destino = "outros"
  const [outrosTexto, setOutrosTexto] = useState(() => {
    const v = editingTransaction?.source_destination || "";
    const lower = v.trim().toLowerCase();
    if (lower.startsWith("latam") || lower.startsWith("smiles") || lower.startsWith("azul")) return "";
    return v;
  });
  // When installment enabled, force "amount" to final_paid_amount
  useEffect(() => {
    if (transactionType === "income" && installment.enabled) {
      const finalPaid = computeFinalPaid(installment);
      setAmount(finalPaid.toFixed(2));
    }
  }, [installment, transactionType]);

  // Update CPM when amount, quantity changes for income transactions
  useEffect(() => {
    if (transactionType === "income" && amount && quantity && parseFloat(quantity) > 0 && !editingTransaction) {
      // Só recalcular CPM para novas transações, não para edição
      const calculatedCpm = parseFloat(amount.replace(',', '.')) / (parseFloat(quantity.replace(',', '.')) * 0.001);
      setCpm(calculatedCpm.toFixed(2));
    }
  }, [amount, quantity, transactionType, editingTransaction]);

  // Update amount when CPM, quantity changes for expense transactions
  useEffect(() => {
    if (transactionType === "expense" && cpm && quantity && parseFloat(quantity) > 0 && !editingTransaction) {
      const calculatedAmount = parseFloat(cpm.replace(',', '.')) * (parseFloat(quantity.replace(',', '.')) * 0.001);
      setAmount(calculatedAmount.toFixed(2));
    }
  }, [cpm, quantity, transactionType, editingTransaction]);

  // Update sourceDestination and CPM when transaction type changes
  useEffect(() => {
    if (transactionType === "expense" && !editingTransaction) {
      setSourceDestination("venda");
      setCpm(defaultCpm ? defaultCpm.toFixed(2) : "0.00");
    } else if (transactionType === "income" && !editingTransaction) {
      setSourceDestination("");
      setCpm("");
    }
  }, [transactionType, editingTransaction, defaultCpm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Para saída Livelo/Esfera, montar sourceDestination conforme regra
      const isLiveloEsferaExpense =
        transactionType === "expense" && (account === "livelo" || account === "esfera");
      const descTrim = autoDescription.trim();
      const outrosTrim = outrosTexto.trim();

      let finalSourceDestination = sourceDestination;
      if (isLiveloEsferaExpense) {
        if (destinoTipo === "outros") {
          // CASO B: salvar APENAS o que o usuário digitou (sem a palavra "outros")
          finalSourceDestination = outrosTrim;
        } else {
          // CASO A: {destino}-{descricao} ou só {destino}
          finalSourceDestination = descTrim ? `${destinoTipo}-${descTrim}` : destinoTipo;
        }
      }

      if (!transactionDate || !finalSourceDestination || !quantity || !cpm) {
        toast({
          title: "Erro",
          description: "Todos os campos são obrigatórios",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // For income transactions, amount is required
      if (transactionType === "income" && !amount) {
        toast({
          title: "Erro",
          description: "O valor é obrigatório para transações de entrada",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      const bonusPctRaw = parseFloat((bonus || "0").replace(",", "."));
      const bonusPct = isNaN(bonusPctRaw) ? 0 : bonusPctRaw;

      const transactionData = {
        user_id: userId,
        transaction_date: transactionDate.getFullYear() + '-' + 
          String(transactionDate.getMonth() + 1).padStart(2, '0') + '-' + 
          String(transactionDate.getDate()).padStart(2, '0'),
        source_destination: finalSourceDestination,
        amount: parseFloat(amount.replace(',', '.')),
        // SAÍDA Livelo/Esfera: bônus NÃO altera a quantidade (regra 4)
        // ENTRADA manual em latam/smiles/azul: mantém comportamento legado (bônus aplica)
        quantity: transactionType === "income" && ['latam', 'smiles', 'azul'].includes(account) && bonusPct > 0
          ? Math.round(parseInt(quantity.replace(/\./g, "")) * (1 + bonusPct / 100))
          : parseInt(quantity.replace(/\./g, "")),
        ...(transactionType === "income" && ['latam', 'smiles', 'azul'].includes(account) && bonusPct > 0 && {
          base_quantity: parseInt(quantity.replace(/\./g, ""))
        }),
        cpm: parseFloat(cpm.replace(',', '.')),
        transaction_type: transactionType,
        account: account,
        ...(transactionType === "income" && ['latam', 'smiles', 'azul'].includes(account) && {
          bonus: bonusPct / 100
        }),
        ...(transactionType === "expense" && ['latam', 'smiles', 'azul'].includes(account) && {
          txemb: parseFloat(txemb.replace(',', '.')),
          pax: parseInt(pax),
          cpm_custo: parseFloat(cpmCusto.replace(',', '.')),
          seller_id: sellerId
        }),
        // Bônus na saída Livelo/Esfera é apenas informativo (regra 4)
        ...(isLiveloEsferaExpense && destinoTipo !== "outros" && bonusPct > 0 && {
          bonus: bonusPct / 100
        }),
        ...(observation && { observation }),
        // Compra parcelada com antecipação (apenas para entradas)
        ...(transactionType === "income" && installment.enabled && {
          is_installment_purchase: true,
          card_used: installment.card || null,
          installments_count: installment.installments ? parseInt(installment.installments) : null,
          original_purchase_amount: parseFloat((installment.originalAmount || "0").replace(/\./g, "").replace(",", ".")) || 0,
          installment_anticipation_discount: parseFloat((installment.discount || "0").replace(/\./g, "").replace(",", ".")) || 0,
          final_paid_amount: computeFinalPaid(installment),
        }),
        ...(transactionType === "income" && !installment.enabled && editingTransaction && {
          is_installment_purchase: false,
          card_used: null,
          installments_count: null,
          original_purchase_amount: null,
          installment_anticipation_discount: 0,
          final_paid_amount: null,
        }),
      };

      if (editingTransaction) {
        await supabase
          .from("transactions")
          .update(transactionData)
          .eq("id", editingTransaction.id);
        
        toast({
          title: "Transação atualizada",
          description: "A transação foi atualizada com sucesso",
        });
      } else {
        // Automação: saída livelo/esfera com destino latam/smiles/azul (NUNCA para "outros")
        const shouldAutoTransfer = isLiveloEsferaExpense && destinoTipo !== "outros";
        const destinoNorm = destinoTipo as "latam" | "smiles" | "azul";

        const transferGroupId = shouldAutoTransfer
          ? (typeof crypto !== 'undefined' && 'randomUUID' in crypto
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2)}`)
          : null;

        const insertPayload: any = { ...transactionData };
        if (transferGroupId) insertPayload.transfer_group_id = transferGroupId;

        const { data: insertedExpense, error: expenseErr } = await supabase
          .from("transactions")
          .insert(insertPayload)
          .select()
          .single();

        if (expenseErr) throw expenseErr;

        if (shouldAutoTransfer && insertedExpense) {
          const { data: existing } = await supabase
            .from("transactions")
            .select("id")
            .eq("transfer_group_id", transferGroupId!)
            .eq("transaction_type", "income");

          if (!existing || existing.length === 0) {
            // Quantidade da entrada = quantidade da saída * (1 + bonus/100)  (regra 6)
            const baseQty = insertedExpense.quantity;
            const bonusDecimal = bonusPct > 0 ? bonusPct / 100 : 0;
            const finalQty = bonusDecimal > 0 ? Math.round(baseQty * (1 + bonusDecimal)) : baseQty;
            // Origem na entrada = {conta_origem}-{descricao}  (regra 7)
            const originLabel = descTrim ? `${account}-${descTrim}` : account;
            const autoEntry: any = {
              user_id: userId,
              transaction_date: insertedExpense.transaction_date,
              source_destination: originLabel,
              amount: insertedExpense.amount,
              quantity: finalQty,
              ...(bonusDecimal > 0 && { base_quantity: baseQty }),
              cpm: finalQty > 0 ? insertedExpense.amount / (finalQty * 0.001) : 0,
              transaction_type: 'income',
              account: destinoNorm,
              bonus: bonusDecimal,
              observation: `Entrada automática gerada a partir da saída ID: ${insertedExpense.id}`,
              transfer_group_id: transferGroupId,
              auto_generated: true,
            };
            const { error: incomeErr } = await supabase.from("transactions").insert(autoEntry);
            if (incomeErr) {
              console.error('Falha ao criar entrada automática:', incomeErr);
              toast({
                title: 'Atenção',
                description: 'Saída registrada, mas falhou ao criar entrada automática.',
                variant: 'destructive',
              });
            } else {
              toast({
                title: 'Transação adicionada',
                description: `Saída registrada e entrada automática criada em ${destinoNorm.toUpperCase()}`,
              });
            }
          } else {
            toast({
              title: 'Transação adicionada',
              description: 'Nova transação foi adicionada com sucesso',
            });
          }
        } else {
          toast({
            title: "Transação adicionada",
            description: "Nova transação foi adicionada com sucesso",
          });
        }
      }
      
      onTransactionAdded();
      if (!editingTransaction) {
        // Reset form but keep transaction type and account
        setTransactionDate(new Date());
        setSourceDestination(transactionType === "expense" ? "venda" : "");
        setAmount("");
        setQuantity("");
        setCpm(transactionType === "expense" && defaultCpm ? defaultCpm.toFixed(2) : (transactionType === "expense" ? "0.00" : ""));
        setBonus("0");
        setTxemb("0.00");
        setPax("1");
        setCpmCusto("0.00");
        setObservation("");
        setSellerId(null);
        setAutoDescription("");
        setDestinoTipo("outros");
        setOutrosTexto("");
        setInstallment({ enabled: false, card: "", installments: "", originalAmount: "", discount: "" });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao salvar a transação",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatNumber = (value: string) => {
    // Allow decimal point or comma and remove escape character
    return value.replace(/[^\d.,]/g, "");
  };


  // Don't show CSV import when editing
  if (editingTransaction) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Editar Transação</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Conta</Label>
              <Select value={account} onValueChange={(value) => setAccount(value as typeof account)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a conta" />
                </SelectTrigger>
                <SelectContent>
                  {(availablePrograms && availablePrograms.length > 0
                    ? availablePrograms
                    : ['livelo', 'azul', 'smiles', 'latam', 'esfera']
                  ).map((key) => {
                    const label =
                      KNOWN_POINT_PROGRAMS.find(p => p.key === key)?.label ||
                      key.charAt(0).toUpperCase() + key.slice(1);
                    return <SelectItem key={key} value={key}>{label}</SelectItem>;
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tipo de Transação</Label>
              <RadioGroup
                value={transactionType}
                onValueChange={(value) => setTransactionType(value as "income" | "expense")}
                className="flex space-x-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="income" id="income" />
                  <Label htmlFor="income" className="cursor-pointer">Entrada</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="expense" id="expense" />
                  <Label htmlFor="expense" className="cursor-pointer">Saída</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="transaction_date">Data</Label>
              <DatePicker
                date={transactionDate}
                onSelect={setTransactionDate}
                placeholder="Selecione uma data"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="source_destination">
                {transactionType === "income" ? "Origem" : "Destino"}
              </Label>
              {transactionType === "expense" && (account === "livelo" || account === "esfera") ? (
                <>
                  <Select
                    value={destinoTipo}
                    onValueChange={(v) => setDestinoTipo(v as typeof destinoTipo)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o destino" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="latam">latam</SelectItem>
                      <SelectItem value="smiles">smiles</SelectItem>
                      <SelectItem value="azul">azul</SelectItem>
                      <SelectItem value="outros">outros (sem automação)</SelectItem>
                    </SelectContent>
                  </Select>
                  {destinoTipo !== "outros" && (
                    <>
                      <p className="text-xs text-primary">
                        Essa saída irá gerar automaticamente uma entrada na conta de destino
                      </p>
                      <div className="space-y-2 pt-2">
                        <Label htmlFor="bonus-auto-edit">Bônus (%) — aplicado na entrada automática</Label>
                        <div className="relative">
                          <Input
                            id="bonus-auto-edit"
                            value={bonus}
                            onChange={(e) => setBonus(formatNumber(e.target.value))}
                            placeholder="Ex: 35 para 35%"
                            className="pr-8"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                        </div>
                      </div>
                      <div className="space-y-2 pt-2">
                        <Label htmlFor="auto-desc-edit">Descrição (compõe a origem da entrada automática)</Label>
                        <Input
                          id="auto-desc-edit"
                          value={autoDescription}
                          onChange={(e) => setAutoDescription(e.target.value)}
                          placeholder="Ex: promo-mes-clube"
                        />
                        {autoDescription.trim() && (
                          <p className="text-xs text-muted-foreground">
                            Destino salvo: <span className="font-mono">{destinoTipo}-{autoDescription.trim()}</span> · Origem na entrada: <span className="font-mono">{account}-{autoDescription.trim()}</span>
                          </p>
                        )}
                      </div>
                    </>
                  )}
                  {destinoTipo === "outros" && (
                    <Input
                      value={outrosTexto}
                      onChange={(e) => setOutrosTexto(e.target.value)}
                      placeholder="Descreva o destino"
                    />
                  )}
                </>
              ) : (
                <Input
                  id="source_destination"
                  value={sourceDestination}
                  onChange={(e) => setSourceDestination(e.target.value)}
                  placeholder={transactionType === "income" ? "Origem dos pontos" : "Destino dos pontos"}
                />
              )}
            </div>

            {transactionType === "income" ? (
              <>
                <InstallmentPurchaseFields value={installment} onChange={setInstallment} />

                <div className="space-y-2">
                  <Label htmlFor="amount">Valor (R$)</Label>
                  <Input
                    id="amount"
                    value={amount}
                    onChange={(e) => setAmount(formatNumber(e.target.value))}
                    readOnly={installment.enabled}
                    className={installment.enabled ? "bg-muted" : undefined}
                    placeholder={installment.enabled ? "Calculado: original − desconto" : "Valor em reais"}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantidade de pontos</Label>
                  <Input
                    id="quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(formatNumber(e.target.value))}
                    placeholder="Quantidade de pontos"
                  />
                </div>

                {['latam', 'smiles', 'azul'].includes(account) && (
                  <div className="space-y-2">
                    <Label htmlFor="bonus">Bônus (%)</Label>
                    <div className="relative">
                      <Input
                        id="bonus"
                        value={bonus}
                        onChange={(e) => setBonus(formatNumber(e.target.value))}
                        placeholder="Ex: 35 para 35%"
                        className="pr-8"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="cpm">CPM (R$/1000 pontos)</Label>
                  <Input
                    id="cpm"
                    value={cpm}
                    readOnly
                    className="bg-muted"
                    placeholder="Calculado automaticamente"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="cpm">CPM Venda (R$/1000 pontos)</Label>
                  <Input
                    id="cpm"
                    value={cpm}
                    onChange={(e) => setCpm(formatNumber(e.target.value))}
                    placeholder="CPM de venda"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantidade de pontos</Label>
                  <Input
                    id="quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(formatNumber(e.target.value))}
                    placeholder="Quantidade de pontos"
                  />
                </div>

                 {['latam', 'smiles', 'azul'].includes(account) && (
                   <>
                     <div className="space-y-2">
                       <Label htmlFor="cpmCusto">CPM Custo (R$/1000 pontos)</Label>
                       <Input
                         id="cpmCusto"
                         value={cpmCusto}
                         onChange={(e) => setCpmCusto(formatNumber(e.target.value))}
                         placeholder="CPM de custo"
                       />
                     </div>

                     <div className="space-y-2">
                       <Label htmlFor="txemb">Taxa de Embarque (R$)</Label>
                       <Input
                         id="txemb"
                         value={txemb}
                         onChange={(e) => setTxemb(formatNumber(e.target.value))}
                         placeholder="Taxa de embarque"
                       />
                     </div>

                     <div className="space-y-2">
                       <Label htmlFor="pax">Passageiros</Label>
                        <Input
                          id="pax"
                          value={pax}
                          onChange={(e) => setPax(e.target.value.replace(/[^\d]/g, ""))}
                          placeholder="Número de passageiros"
                          type="number"
                          min="0"
                        />
                     </div>
                     <SellerSelect
                       value={sellerId}
                       onChange={setSellerId}
                     />
                   </>
                 )}

                <div className="space-y-2">
                  <Label htmlFor="amount">Valor (R$)</Label>
                  <Input
                    id="amount"
                    value={amount}
                    readOnly
                    className="bg-muted"
                    placeholder="Calculado automaticamente"
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="observation">Observação</Label>
              <Input
                id="observation"
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
                placeholder="Observação sobre a transação (opcional)"
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancelar
              </Button>
            )}
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Salvando..." : "Atualizar"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-md">
      <Tabs defaultValue="manual" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="manual">Manual</TabsTrigger>
          <TabsTrigger value="paste-income">Colar Entrada</TabsTrigger>
          <TabsTrigger value="paste-expense">Colar Saída</TabsTrigger>
        </TabsList>
        
        <TabsContent value="manual">
          <Card>
            <CardHeader>
              <CardTitle>Adicionar Nova Transação</CardTitle>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Conta</Label>
                  <Select value={account} onValueChange={(value) => setAccount(value as typeof account)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a conta" />
                    </SelectTrigger>
                    <SelectContent>
                      {(availablePrograms && availablePrograms.length > 0
                        ? availablePrograms
                        : ['livelo', 'azul', 'smiles', 'latam', 'esfera']
                      ).map((key) => {
                        const label =
                          KNOWN_POINT_PROGRAMS.find(p => p.key === key)?.label ||
                          key.charAt(0).toUpperCase() + key.slice(1);
                        return <SelectItem key={key} value={key}>{label}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Tipo de Transação</Label>
                  <RadioGroup
                    value={transactionType}
                    onValueChange={(value) => setTransactionType(value as "income" | "expense")}
                    className="flex space-x-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="income" id="income" />
                      <Label htmlFor="income" className="cursor-pointer">Entrada</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="expense" id="expense" />
                      <Label htmlFor="expense" className="cursor-pointer">Saída</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="transaction_date">Data</Label>
                  <DatePicker
                    date={transactionDate}
                    onSelect={setTransactionDate}
                    placeholder="Selecione uma data"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="source_destination">
                    {transactionType === "income" ? "Origem" : "Destino"}
                  </Label>
                  {transactionType === "expense" && (account === "livelo" || account === "esfera") ? (
                    <>
                      <Select
                        value={destinoTipo}
                        onValueChange={(v) => setDestinoTipo(v as typeof destinoTipo)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o destino" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="latam">latam</SelectItem>
                          <SelectItem value="smiles">smiles</SelectItem>
                          <SelectItem value="azul">azul</SelectItem>
                          <SelectItem value="outros">outros (sem automação)</SelectItem>
                        </SelectContent>
                      </Select>
                      {destinoTipo !== "outros" && (
                        <>
                          <p className="text-xs text-primary">
                            Essa saída irá gerar automaticamente uma entrada na conta de destino
                          </p>
                          <div className="space-y-2 pt-2">
                            <Label htmlFor="bonus-auto">Bônus (%) — aplicado na entrada automática</Label>
                            <div className="relative">
                              <Input
                                id="bonus-auto"
                                value={bonus}
                                onChange={(e) => setBonus(formatNumber(e.target.value))}
                                placeholder="Ex: 35 para 35%"
                                className="pr-8"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                            </div>
                          </div>
                          <div className="space-y-2 pt-2">
                            <Label htmlFor="auto-desc">Descrição (compõe a origem da entrada automática)</Label>
                            <Input
                              id="auto-desc"
                              value={autoDescription}
                              onChange={(e) => setAutoDescription(e.target.value)}
                              placeholder="Ex: promo-mes-clube"
                            />
                            {autoDescription.trim() && (
                              <p className="text-xs text-muted-foreground">
                                Destino salvo: <span className="font-mono">{destinoTipo}-{autoDescription.trim()}</span> · Origem na entrada: <span className="font-mono">{account}-{autoDescription.trim()}</span>
                              </p>
                            )}
                          </div>
                        </>
                      )}
                      {destinoTipo === "outros" && (
                        <Input
                          value={outrosTexto}
                          onChange={(e) => setOutrosTexto(e.target.value)}
                          placeholder="Descreva o destino"
                        />
                      )}
                    </>
                  ) : (
                    <Input
                      id="source_destination"
                      value={sourceDestination}
                      onChange={(e) => setSourceDestination(e.target.value)}
                      placeholder={transactionType === "income" ? "Origem dos pontos" : "Destino dos pontos"}
                    />
                  )}
                </div>

                {transactionType === "income" ? (
                  <>
                    <InstallmentPurchaseFields value={installment} onChange={setInstallment} />

                    <div className="space-y-2">
                      <Label htmlFor="amount">Valor (R$)</Label>
                      <Input
                        id="amount"
                        value={amount}
                        onChange={(e) => setAmount(formatNumber(e.target.value))}
                        readOnly={installment.enabled}
                        className={installment.enabled ? "bg-muted" : undefined}
                        placeholder={installment.enabled ? "Calculado: original − desconto" : "Valor em reais"}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantidade de pontos</Label>
                      <Input
                        id="quantity"
                        value={quantity}
                        onChange={(e) => setQuantity(formatNumber(e.target.value))}
                        placeholder="Quantidade de pontos"
                      />
                    </div>

                    {['latam', 'smiles', 'azul'].includes(account) && (
                      <div className="space-y-2">
                        <Label htmlFor="bonus">Bônus (%)</Label>
                        <div className="relative">
                          <Input
                            id="bonus"
                            value={bonus}
                            onChange={(e) => setBonus(formatNumber(e.target.value))}
                            placeholder="Ex: 35 para 35%"
                            className="pr-8"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="cpm">CPM (R$/1000 pontos)</Label>
                      <Input
                        id="cpm"
                        value={cpm}
                        readOnly
                        className="bg-muted"
                        placeholder="Calculado automaticamente"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="cpm">CPM Venda (R$/1000 pontos)</Label>
                      <Input
                        id="cpm"
                        value={cpm}
                        onChange={(e) => setCpm(formatNumber(e.target.value))}
                        placeholder="CPM de venda"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantidade de pontos</Label>
                      <Input
                        id="quantity"
                        value={quantity}
                        onChange={(e) => setQuantity(formatNumber(e.target.value))}
                        placeholder="Quantidade de pontos"
                      />
                    </div>

                    {['latam', 'smiles', 'azul'].includes(account) && (
                      <>
                        <div className="space-y-2">
                          <Label htmlFor="cpmCusto">CPM Custo (R$/1000 pontos)</Label>
                          <Input
                            id="cpmCusto"
                            value={cpmCusto}
                            onChange={(e) => setCpmCusto(formatNumber(e.target.value))}
                            placeholder="CPM de custo"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="txemb">Taxa de Embarque (R$)</Label>
                          <Input
                            id="txemb"
                            value={txemb}
                            onChange={(e) => setTxemb(formatNumber(e.target.value))}
                            placeholder="Taxa de embarque"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="pax">Passageiros</Label>
                          <Input
                            id="pax"
                            value={pax}
                            onChange={(e) => setPax(e.target.value.replace(/[^\d]/g, ""))}
                            placeholder="Número de passageiros"
                            type="number"
                            min="0"
                          />
                        </div>
                        <SellerSelect
                          value={sellerId}
                          onChange={setSellerId}
                        />
                      </>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="amount">Valor (R$)</Label>
                      <Input
                        id="amount"
                        value={amount}
                        readOnly
                        className="bg-muted"
                        placeholder="Calculado automaticamente"
                      />
                    </div>
                  </>
                )}

                <div className="space-y-2">
                  <Label htmlFor="observation">Observação</Label>
                  <Input
                    id="observation"
                    value={observation}
                    onChange={(e) => setObservation(e.target.value)}
                    placeholder="Observação sobre a transação (opcional)"
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isLoading} className="w-full">
                  {isLoading ? "Salvando..." : "Adicionar"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>
        
        <TabsContent value="paste-income">
          <ExcelPasteIncome userId={userId} onImportComplete={onTransactionAdded} />
        </TabsContent>
        
        <TabsContent value="paste-expense">
          <ExcelPasteExpense userId={userId} onImportComplete={onTransactionAdded} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
