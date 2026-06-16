import { useState } from "react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ClipboardPaste, FileSpreadsheet } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

interface ExcelPasteInternationalExitProps {
  userId: string;
  onImportComplete: () => void;
}

export function ExcelPasteInternationalExit({ userId, onImportComplete }: ExcelPasteInternationalExitProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [pastedData, setPastedData] = useState("");
  const [selectedAirline, setSelectedAirline] = useState<string>("tap");

  const parseExcelData = (text: string) => {
    const lines = text.split('\n').filter(line => line.trim());
    
    const transactions = [];
    const errors: string[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      let values: string[] = [];
      
      // Primeiro tentar split por tabs (Excel)
      if (line.includes('\t')) {
        values = line.split('\t').map(v => v.trim());
      } else {
        // Se não tem tabs, separar por espaços
        values = line.split(/\s+/);
      }
      
      // Formato esperado: data, origem, cpm venda, cpm custo, quantidade, taxa embarque, passageiro
      const expectedColumns = 7;
      if (values.length < expectedColumns) {
        errors.push(`Linha ${i + 1}: Dados insuficientes (precisa de: data, origem, cpm venda, cpm custo, quantidade, taxa embarque, passageiro)`);
        continue;
      }
      
      const rawDate = values[0].trim();
      const origin = values[1].trim();
      const rawSaleCpm = values[2].trim().replace(',', '.').replace('R$', '').replace(' ', '');
      const rawCostCpm = values[3].trim().replace(',', '.').replace('R$', '').replace(' ', '');
      const rawQuantity = values[4].trim().replace(/\./g, '');
      const rawBoardingFee = values[5].trim().replace(',', '.').replace('R$', '').replace(' ', '');
      const rawPassenger = values[6].trim();
      
      // Converter data de dd/mm/aa para YYYY-MM-DD
      let transaction_date = null;
      if (rawDate.match(/^\d{1,2}\/\d{1,2}\/\d{2,4}$/)) {
        const [day, month, year] = rawDate.split('/');
        const fullYear = year.length === 2 ? `20${year}` : year;
        transaction_date = `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      } else {
        errors.push(`Linha ${i + 1}: Data inválida "${rawDate}" (use formato dd/mm/aa ou dd/mm/aaaa)`);
        continue;
      }
      
      if (!origin) {
        errors.push(`Linha ${i + 1}: Origem é obrigatória`);
        continue;
      }
      
      const sale_cpm = parseFloat(rawSaleCpm);
      if (isNaN(sale_cpm) || sale_cpm < 0) {
        errors.push(`Linha ${i + 1}: CPM de venda inválido "${rawSaleCpm}"`);
        continue;
      }
      
      const cost_cpm = parseFloat(rawCostCpm);
      if (isNaN(cost_cpm) || cost_cpm < 0) {
        errors.push(`Linha ${i + 1}: CPM de custo inválido "${rawCostCpm}"`);
        continue;
      }
      
      const quantity_used = parseInt(rawQuantity);
      if (isNaN(quantity_used) || quantity_used <= 0) {
        errors.push(`Linha ${i + 1}: Quantidade inválida "${rawQuantity}"`);
        continue;
      }
      
      const boarding_fee = parseFloat(rawBoardingFee);
      if (isNaN(boarding_fee) || boarding_fee < 0) {
        errors.push(`Linha ${i + 1}: Taxa de embarque inválida "${rawBoardingFee}"`);
        continue;
      }
      
      const passenger = parseInt(rawPassenger);
      if (isNaN(passenger) || passenger < 0) {
        errors.push(`Linha ${i + 1}: Passageiro inválido "${rawPassenger}"`);
        continue;
      }
      
      // Calcular valores
      const sale_value = (sale_cpm * quantity_used * 0.001);
      const cost_value = (cost_cpm * quantity_used * 0.001);
      const net_profit = sale_value - cost_value;
      
      const transactionData = {
        user_id: userId,
        airline: selectedAirline,
        transaction_type: 'exit',
        transaction_date,
        origin,
        sale_value: parseFloat(sale_value.toFixed(2)),
        cost_value: parseFloat(cost_value.toFixed(2)),
        quantity_used,
        sale_cpm: parseFloat(sale_cpm.toFixed(2)),
        cost_cpm: parseFloat(cost_cpm.toFixed(2)),
        exit_cost: parseFloat(cost_value.toFixed(2)),
        boarding_fee: parseFloat(boarding_fee.toFixed(2)),
        passenger: passenger.toString(),
        net_profit: parseFloat(net_profit.toFixed(2)),
      };
      
      transactions.push(transactionData);
    }
    
    return { transactions, errors };
  };

  const handleProcessData = async () => {
    if (!pastedData.trim()) {
      toast({
        title: "Erro",
        description: "Cole os dados da planilha na área de texto",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { transactions, errors } = parseExcelData(pastedData);

      if (errors.length > 0) {
        toast({
          title: "Erros encontrados",
          description: `${errors.length} erro(s): ${errors[0]}${errors.length > 1 ? ' e mais...' : ''}`,
          variant: "destructive",
        });
        console.error("Erros de validação:", errors);
      }

      if (transactions.length === 0) {
        toast({
          title: "Erro",
          description: "Nenhuma transação válida encontrada nos dados colados",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      const { error } = await supabase
        .from("international_miles")
        .insert(transactions);

      if (error) {
        throw error;
      }

      toast({
        title: "Importação concluída",
        description: `${transactions.length} saídas importadas${errors.length > 0 ? ` (${errors.length} erro(s) ignorados)` : ' com sucesso'}`,
      });

      onImportComplete();
      setPastedData("");
      
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao processar os dados de saída",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardPaste className="h-5 w-5" />
          Colar Saídas - Milhas Internacionais
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="airline-select">Selecione a companhia</Label>
          <Select value={selectedAirline} onValueChange={setSelectedAirline}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a companhia" />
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
        
        <div className="space-y-2">
          <Label htmlFor="excel-data">Cole os dados do Excel aqui</Label>
          <Textarea
            id="excel-data"
            placeholder="Cole as linhas da planilha Excel aqui..."
            value={pastedData}
            onChange={(e) => setPastedData(e.target.value)}
            disabled={isLoading}
            className="min-h-[200px] font-mono text-sm"
          />
        </div>
        
        <div className="text-sm text-muted-foreground space-y-3">
          <div>
            <p className="font-medium mb-2 flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Como usar:
            </p>
            <ol className="text-xs space-y-1 list-decimal list-inside ml-4">
              <li>No Excel, selecione as colunas: <strong>Data | Origem | CPM Venda | CPM Custo | Quantidade | Taxa Embarque | Passageiro</strong></li>
              <li>Copie as células selecionadas (Ctrl+C)</li>
              <li>Cole aqui na caixa de texto (Ctrl+V)</li>
              <li>Clique em "Processar Dados"</li>
            </ol>
          </div>
          
          <div>
            <p className="font-medium mb-1">📋 Formato esperado (7 campos):</p>
            <div className="text-xs font-mono bg-muted p-2 rounded space-y-1">
              <div><strong>Com tabs (Excel):</strong> 15/01/24	Venda	35.00	30.00	50000	250.00	1</div>
              <div><strong>Separado por espaços:</strong> 14/04/25 venda 35,00 30,00 40000 200,00 1</div>
            </div>
          </div>
          
          <div>
            <p className="font-medium mb-1">📝 Campos obrigatórios:</p>
            <ul className="text-xs space-y-1 list-disc list-inside">
              <li><strong>Data:</strong> dd/mm/aa ou dd/mm/aaaa</li>
              <li><strong>Origem:</strong> descrição da saída</li>
              <li><strong>CPM Venda:</strong> custo por mil na venda (R$)</li>
              <li><strong>CPM Custo:</strong> custo por mil de aquisição (R$)</li>
              <li><strong>Quantidade:</strong> número inteiro de milhas utilizadas</li>
              <li><strong>Taxa Embarque:</strong> valor da taxa (R$)</li>
              <li><strong>Passageiro:</strong> número do passageiro</li>
            </ul>
          </div>
        </div>
        
        <Button 
          onClick={handleProcessData}
          disabled={isLoading || !pastedData.trim()}
          className="w-full"
        >
          {isLoading ? "Processando..." : "Processar Dados"}
        </Button>
        
        {isLoading && (
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Processando saídas de milhas internacionais...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}