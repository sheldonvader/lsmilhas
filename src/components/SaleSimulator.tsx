import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Calculator } from "lucide-react";

const fmtBRL = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function SaleSimulator() {
  const [milhas, setMilhas] = useState<string>("");
  const [cpm, setCpm] = useState<string>("");
  const [taxa, setTaxa] = useState<string>("");

  const parse = (v: string) => {
    const n = parseFloat(v.replace(",", "."));
    return isNaN(n) ? 0 : n;
  };

  const milhasVendidas = parse(milhas);
  const cpmVenda = parse(cpm);
  const taxaEmbarque = parse(taxa);

  const { valorMilhas, valorTotal, hasResult } = useMemo(() => {
    const vm = milhasVendidas * 0.001 * cpmVenda;
    const vt = vm + taxaEmbarque;
    const has = milhasVendidas > 0 && cpmVenda > 0;
    return { valorMilhas: vm, valorTotal: vt, hasResult: has };
  }, [milhasVendidas, cpmVenda, taxaEmbarque]);

  const handleClear = () => {
    setMilhas("");
    setCpm("");
    setTaxa("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Calculator className="h-5 w-5" />
          Simulador de Venda
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="sim-milhas">Milhas vendidas</Label>
            <Input
              id="sim-milhas"
              type="number"
              inputMode="numeric"
              placeholder="Ex.: 1000"
              value={milhas}
              onChange={(e) => setMilhas(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sim-cpm">CPM de venda (R$)</Label>
            <Input
              id="sim-cpm"
              type="number"
              step="0.01"
              inputMode="decimal"
              placeholder="Ex.: 27,50"
              value={cpm}
              onChange={(e) => setCpm(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sim-taxa">Taxa de embarque (R$)</Label>
            <Input
              id="sim-taxa"
              type="number"
              step="0.01"
              inputMode="decimal"
              placeholder="Ex.: 100,10"
              value={taxa}
              onChange={(e) => setTaxa(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Valor das milhas</div>
            <div className="mt-1 text-xl font-semibold">
              {hasResult ? fmtBRL(valorMilhas) : "—"}
            </div>
          </div>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Taxa de embarque</div>
            <div className="mt-1 text-xl font-semibold">
              {taxaEmbarque > 0 ? fmtBRL(taxaEmbarque) : "—"}
            </div>
          </div>
          <div className="rounded-lg border-2 border-primary bg-primary/5 p-4">
            <div className="text-xs text-primary uppercase tracking-wide font-medium">Valor total da passagem</div>
            <div className="mt-1 text-2xl font-bold text-primary">
              {hasResult ? fmtBRL(valorTotal) : "—"}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button variant="outline" onClick={handleClear}>
            Limpar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
