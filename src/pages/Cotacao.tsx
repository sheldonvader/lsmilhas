import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AirportSelect } from "@/components/AirportSelect";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Plus, Trash2, Plane, Trophy, DollarSign, MapPin, Calendar, FileDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generateCotacaoPdf } from "@/lib/cotacaoPdf";
import { DatePicker } from "@/components/ui/date-picker";
import { format } from "date-fns";
import logo from "@/assets/logo.jpg";
import logoSmiles from "@/assets/logo-smiles.png";
import logoLatam from "@/assets/logo-latam.png";
import logoAzul from "@/assets/logo-azul.png";

const AIRLINE_OPTIONS = [
  { value: "latam", label: "LATAM" },
  { value: "gol", label: "GOL" },
  { value: "azul", label: "Azul" },
];

const airlineLogos: Record<string, string> = {
  smiles: logoSmiles,
  latam: logoLatam,
  azul: logoAzul,
};

const getAirlineLogo = (name: string): string | null => {
  const lower = name.toLowerCase().trim();
  for (const [key, src] of Object.entries(airlineLogos)) {
    if (lower.includes(key)) return src;
  }
  return null;
};

interface MilesOption {
  id: string;
  programa: string;
  milhas: number;
  valorCobrado: number;
  taxaEmbarque: number;
  link: string;
}

interface CashOption {
  id: string;
  companhia: string;
  valor: number;
  observacoes: string;
  link: string;
}

const Cotacao = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [tipoViagem, setTipoViagem] = useState<"ida" | "ida_volta">("ida_volta");
  const [origem, setOrigem] = useState("");
  const [destino, setDestino] = useState("");
  const [dataIda, setDataIda] = useState<Date | null>(null);
  const [dataVolta, setDataVolta] = useState<Date | null>(null);
  const [passageiro, setPassageiro] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [milesOptions, setMilesOptions] = useState<MilesOption[]>([]);
  const [cashOptions, setCashOptions] = useState<CashOption[]>([]);

  const addMilesOption = () => {
    setMilesOptions((prev) => [
      ...prev,
      { id: crypto.randomUUID(), programa: "", milhas: 0, valorCobrado: 0, taxaEmbarque: 0, link: "" },
    ]);
  };

  const updateMilesOption = (id: string, field: keyof MilesOption, value: string | number) => {
    setMilesOptions((prev) =>
      prev.map((o) => (o.id === id ? { ...o, [field]: value } : o))
    );
  };

  const removeMilesOption = (id: string) => {
    setMilesOptions((prev) => prev.filter((o) => o.id !== id));
  };

  const addCashOption = () => {
    setCashOptions((prev) => [
      ...prev,
      { id: crypto.randomUUID(), companhia: "", valor: 0, observacoes: "", link: "" },
    ]);
  };

  const updateCashOption = (id: string, field: keyof CashOption, value: string | number) => {
    setCashOptions((prev) =>
      prev.map((o) => (o.id === id ? { ...o, [field]: value } : o))
    );
  };

  const removeCashOption = (id: string) => {
    setCashOptions((prev) => prev.filter((o) => o.id !== id));
  };

  const calcCpm = (valorCobrado: number, milhas: number) =>
    milhas > 0 ? (valorCobrado / milhas) * 1000 : 0;

  const calcValorTotal = (valorCobrado: number, taxa: number) => valorCobrado + taxa;

  const formatCurrency = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const formatDateStr = (d: Date | null) => {
    if (!d) return "—";
    return format(d, "dd/MM/yyyy");
  };

  const toIsoDate = (d: Date | null) => {
    if (!d) return "";
    return format(d, "yyyy-MM-dd");
  };

  const bestMilesOption = useMemo(() => {
    if (milesOptions.length === 0) return null;
    let best: MilesOption | null = null;
    let bestTotal = Infinity;
    for (const o of milesOptions) {
      const total = calcValorTotal(o.valorCobrado, o.taxaEmbarque);
      if (total > 0 && total < bestTotal) {
        bestTotal = total;
        best = o;
      }
    }
    return best;
  }, [milesOptions]);

  const bestCashOption = useMemo(() => {
    if (cashOptions.length === 0) return null;
    let best: CashOption | null = null;
    let bestVal = Infinity;
    for (const o of cashOptions) {
      if (o.valor > 0 && o.valor < bestVal) {
        bestVal = o.valor;
        best = o;
      }
    }
    return best;
  }, [cashOptions]);

  const resumo = useMemo(() => {
    const bestMilesTotal = bestMilesOption
      ? calcValorTotal(bestMilesOption.valorCobrado, bestMilesOption.taxaEmbarque)
      : Infinity;
    const bestCashVal = bestCashOption ? bestCashOption.valor : Infinity;

    if (bestMilesTotal === Infinity && bestCashVal === Infinity) return null;

    if (bestMilesTotal <= bestCashVal && bestMilesOption) {
      const economia = bestCashVal !== Infinity ? bestCashVal - bestMilesTotal : 0;
      const pctEconomia = bestCashVal !== Infinity && bestCashVal > 0 ? (economia / bestCashVal) * 100 : 0;
      return {
        tipo: "Milhas" as const,
        label: bestMilesOption.programa || "Programa",
        valor: bestMilesTotal,
        economia,
        pctEconomia,
      };
    }
    if (bestCashOption) {
      const economia = bestMilesTotal !== Infinity ? bestMilesTotal - bestCashVal : 0;
      const pctEconomia = bestMilesTotal !== Infinity && bestMilesTotal > 0 ? (economia / bestMilesTotal) * 100 : 0;
      return {
        tipo: "Dinheiro" as const,
        label: bestCashOption.companhia || "Companhia",
        valor: bestCashVal,
        economia,
        pctEconomia,
      };
    }
    return null;
  }, [bestMilesOption, bestCashOption]);

  const handleSalvar = () => {
    if (!origem || !destino || !dataIda) {
      toast({ title: "Campos obrigatórios", description: "Preencha origem, destino e data de ida.", variant: "destructive" });
      return;
    }
    if (tipoViagem === "ida_volta" && !dataVolta) {
      toast({ title: "Campo obrigatório", description: "Preencha a data de volta.", variant: "destructive" });
      return;
    }
    toast({ title: "Cotação salva", description: "A cotação foi salva localmente com sucesso." });
  };

  const handleGeneratePdf = async (isInternal: boolean) => {
    if (!origem || !destino || !dataIda) {
      toast({ title: "Campos obrigatórios", description: "Preencha origem, destino e data de ida para gerar o PDF.", variant: "destructive" });
      return;
    }
    const pdfMilesOptions = milesOptions.map((o) => ({
      programa: o.programa,
      milhas: o.milhas,
      cpm: o.milhas > 0 ? (o.valorCobrado / o.milhas) * 1000 : 0,
      taxaEmbarque: o.taxaEmbarque,
      link: o.link,
    }));
    const pdfCashOptions = cashOptions.map((o) => ({
      companhia: o.companhia,
      valor: o.valor,
      observacoes: o.observacoes,
      link: o.link,
    }));
    await generateCotacaoPdf({
      tipoViagem,
      origem,
      destino,
      dataIda: toIsoDate(dataIda),
      dataVolta: toIsoDate(dataVolta),
      passageiro,
      observacoes,
      milesOptions: pdfMilesOptions,
      cashOptions: pdfCashOptions,
      isInternal,
    });
    toast({ title: "PDF gerado", description: isInternal ? "PDF interno gerado com sucesso." : "PDF do cliente gerado com sucesso." });
  };

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto space-y-8 print:space-y-6">

        {/* ── Header ── */}
        <div className="flex items-center gap-4 print:hidden">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </div>

        <div className="text-center space-y-3 pb-4 border-b border-border">
          <img src={logo} alt="LS Milhas" className="w-20 h-20 mx-auto rounded-lg" />
          <div className="flex items-center justify-center gap-2 text-primary">
            <Plane className="h-7 w-7" />
            <h1 className="text-2xl font-bold tracking-tight">Cotação de Passagem</h1>
          </div>
          <p className="text-sm text-muted-foreground">Comparativo de opções para sua viagem</p>
        </div>

        {/* ── Dados da viagem ── */}
        <Card className="shadow-sm border-border">
          <div className="bg-primary/5 px-6 py-3 border-b border-border rounded-t-lg">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-primary flex items-center gap-2">
              <MapPin className="h-4 w-4" /> Dados da Viagem
            </h2>
          </div>
          <CardContent className="pt-5 space-y-5">
            <RadioGroup
              value={tipoViagem}
              onValueChange={(v) => setTipoViagem(v as "ida" | "ida_volta")}
              className="flex gap-6"
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem value="ida" id="tipo-ida" />
                <Label htmlFor="tipo-ida" className="cursor-pointer font-normal">Somente ida</Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="ida_volta" id="tipo-ida-volta" />
                <Label htmlFor="tipo-ida-volta" className="cursor-pointer font-normal">Ida e volta</Label>
              </div>
            </RadioGroup>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Origem *</Label>
                <AirportSelect value={origem} onChange={setOrigem} placeholder="Digite cidade ou código (ex: GRU)" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Destino *</Label>
                <AirportSelect value={destino} onChange={setDestino} placeholder="Digite cidade ou código (ex: MIA)" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Data de ida *
                </Label>
                <DatePicker
                  date={dataIda}
                  onSelect={(d) => setDataIda(d || null)}
                  placeholder="DD/MM/AAAA"
                />
              </div>
              {tipoViagem === "ida_volta" && (
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Data de volta *
                  </Label>
                  <DatePicker
                    date={dataVolta}
                    onSelect={(d) => setDataVolta(d || null)}
                    placeholder="DD/MM/AAAA"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Passageiro</Label>
                <Input placeholder="Opcional" value={passageiro} onChange={(e) => setPassageiro(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Observações</Label>
              <Textarea placeholder="Opcional" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
            </div>
          </CardContent>
        </Card>

        {/* ── Opções com Milhas ── */}
        <Card className="shadow-sm border-border">
          <div className="bg-primary/5 px-6 py-3 border-b border-border rounded-t-lg flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-primary flex items-center gap-2">
              <Plane className="h-4 w-4" /> Opções com Milhas
            </h2>
            <Button size="sm" onClick={addMilesOption} className="gap-1 print:hidden">
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </div>
          <CardContent className="p-0">
            {milesOptions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhuma opção adicionada. Clique em "Adicionar" acima.
              </p>
            ) : (
              <div className="overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Cia Aérea</TableHead>
                      <TableHead className="text-right font-semibold">Milhas</TableHead>
                      <TableHead className="text-right font-semibold">Valor Cobrado</TableHead>
                      <TableHead className="text-right font-semibold">Taxa Embarque</TableHead>
                      <TableHead className="text-right font-semibold">CPM</TableHead>
                      <TableHead className="text-right font-semibold">Valor Total</TableHead>
                      <TableHead className="font-semibold">Link</TableHead>
                      <TableHead className="w-10 print:hidden"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {milesOptions.map((opt) => {
                      const cpm = calcCpm(opt.valorCobrado, opt.milhas);
                      const valorTotal = calcValorTotal(opt.valorCobrado, opt.taxaEmbarque);
                      const isBest = bestMilesOption?.id === opt.id && valorTotal > 0;
                      return (
                        <TableRow
                          key={opt.id}
                          className={isBest ? "bg-success/5 border-l-2 border-l-success" : ""}
                        >
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {isBest && <Trophy className="h-4 w-4 text-success shrink-0" />}
                              {getAirlineLogo(opt.programa) && (
                                <img src={getAirlineLogo(opt.programa)!} alt="" className="h-6 w-auto shrink-0 rounded" />
                              )}
                              <Select
                                value={opt.programa}
                                onValueChange={(v) => updateMilesOption(opt.id, "programa", v)}
                              >
                                <SelectTrigger className="min-w-[130px]">
                                  <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                                <SelectContent>
                                  {AIRLINE_OPTIONS.map((a) => (
                                    <SelectItem key={a.value} value={a.label}>
                                      <div className="flex items-center gap-2">
                                        {getAirlineLogo(a.label) && (
                                          <img src={getAirlineLogo(a.label)!} alt="" className="h-4 w-auto rounded" />
                                        )}
                                        {a.label}
                                      </div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={opt.milhas || ""}
                              onChange={(e) => updateMilesOption(opt.id, "milhas", Number(e.target.value))}
                              className="text-right min-w-[100px]"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              step="0.01"
                              value={opt.valorCobrado || ""}
                              onChange={(e) => updateMilesOption(opt.id, "valorCobrado", Number(e.target.value))}
                              className="text-right min-w-[100px]"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              step="0.01"
                              value={opt.taxaEmbarque || ""}
                              onChange={(e) => updateMilesOption(opt.id, "taxaEmbarque", Number(e.target.value))}
                              className="text-right min-w-[100px]"
                            />
                          </TableCell>
                          <TableCell className="text-right font-medium whitespace-nowrap text-muted-foreground">
                            {cpm > 0 ? cpm.toFixed(2) : "—"}
                          </TableCell>
                          <TableCell className={`text-right font-bold whitespace-nowrap ${isBest ? "text-success" : ""}`}>
                            {formatCurrency(valorTotal)}
                          </TableCell>
                          <TableCell>
                            <Input
                              placeholder="https://..."
                              value={opt.link}
                              onChange={(e) => updateMilesOption(opt.id, "link", e.target.value)}
                              className="min-w-[140px] text-xs"
                            />
                          </TableCell>
                          <TableCell className="print:hidden">
                            <Button variant="ghost" size="icon" onClick={() => removeMilesOption(opt.id)} className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Valor direto nas Cias ── */}
        <Card className="shadow-sm border-border">
          <div className="bg-primary/5 px-6 py-3 border-b border-border rounded-t-lg flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-primary flex items-center gap-2">
              <DollarSign className="h-4 w-4" /> Valor direto nas Cias
            </h2>
            <Button size="sm" onClick={addCashOption} className="gap-1 print:hidden">
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </div>
          <CardContent className="p-0">
            {cashOptions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhuma opção adicionada. Clique em "Adicionar" acima.
              </p>
            ) : (
              <div className="overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="font-semibold">Cia Aérea</TableHead>
                      <TableHead className="text-right font-semibold">Valor (R$)</TableHead>
                      <TableHead className="font-semibold">Observações</TableHead>
                      <TableHead className="font-semibold">Link</TableHead>
                      <TableHead className="w-10 print:hidden"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cashOptions.map((opt) => {
                      const isBest = bestCashOption?.id === opt.id && opt.valor > 0;
                      return (
                        <TableRow
                          key={opt.id}
                          className={isBest ? "bg-success/5 border-l-2 border-l-success" : ""}
                        >
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {isBest && <Trophy className="h-4 w-4 text-success shrink-0" />}
                              {getAirlineLogo(opt.companhia) && (
                                <img src={getAirlineLogo(opt.companhia)!} alt="" className="h-6 w-auto shrink-0 rounded" />
                              )}
                              <Select
                                value={opt.companhia}
                                onValueChange={(v) => updateCashOption(opt.id, "companhia", v)}
                              >
                                <SelectTrigger className="min-w-[130px]">
                                  <SelectValue placeholder="Selecione" />
                                </SelectTrigger>
                                <SelectContent>
                                  {AIRLINE_OPTIONS.map((a) => (
                                    <SelectItem key={a.value} value={a.label}>
                                      <div className="flex items-center gap-2">
                                        {getAirlineLogo(a.label) && (
                                          <img src={getAirlineLogo(a.label)!} alt="" className="h-4 w-auto rounded" />
                                        )}
                                        {a.label}
                                      </div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              step="0.01"
                              value={opt.valor || ""}
                              onChange={(e) => updateCashOption(opt.id, "valor", Number(e.target.value))}
                              className="text-right min-w-[120px]"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              placeholder="Opcional"
                              value={opt.observacoes}
                              onChange={(e) => updateCashOption(opt.id, "observacoes", e.target.value)}
                              className="min-w-[150px]"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              placeholder="https://..."
                              value={opt.link}
                              onChange={(e) => updateCashOption(opt.id, "link", e.target.value)}
                              className="min-w-[140px] text-xs"
                            />
                          </TableCell>
                          <TableCell className="print:hidden">
                            <Button variant="ghost" size="icon" onClick={() => removeCashOption(opt.id)} className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Resumo da Cotação ── */}
        {resumo && (
          <Card className="shadow-md border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
            <CardContent className="py-5 px-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                    <Trophy className="h-3.5 w-3.5 text-success" /> Melhor opção encontrada
                  </p>
                  <p className="text-lg font-bold text-foreground">
                    {resumo.label}{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      ({resumo.tipo})
                    </span>
                  </p>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-2xl font-bold text-primary">{formatCurrency(resumo.valor)}</p>
                  {resumo.economia > 0 && (
                    <p className="text-sm text-success font-medium">
                      Economia de {formatCurrency(resumo.economia)} ({resumo.pctEconomia.toFixed(1)}%) vs. outra modalidade
                    </p>
                  )}
                </div>
              </div>

              {(origem || destino) && (
                <div className="mt-4 pt-3 border-t border-border/50 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                  {origem && destino && (
                    <span>
                      <strong className="text-foreground">{origem}</strong> → <strong className="text-foreground">{destino}</strong>
                    </span>
                  )}
                  {dataIda && <span>Ida: {formatDateStr(dataIda)}</span>}
                  {tipoViagem === "ida_volta" && dataVolta && <span>Volta: {formatDateStr(dataVolta)}</span>}
                  {passageiro && <span>Passageiro: {passageiro}</span>}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── Ações ── */}
        <div className="flex flex-wrap justify-end gap-3 print:hidden">
          <Button
            variant="outline"
            size="lg"
            className="gap-2 px-6"
            onClick={() => handleGeneratePdf(false)}
          >
            <FileDown className="h-4 w-4" /> PDF Cliente
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="gap-2 px-6"
            onClick={() => handleGeneratePdf(true)}
          >
            <FileDown className="h-4 w-4" /> PDF Interno
          </Button>
          <Button onClick={handleSalvar} size="lg" className="gap-2 px-8">
            Salvar Cotação
          </Button>
        </div>
      </div>
    </MainLayout>
  );
};

export default Cotacao;
