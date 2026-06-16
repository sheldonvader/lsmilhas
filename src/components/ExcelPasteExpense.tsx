import { useState } from "react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ClipboardPaste, FileSpreadsheet } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

interface ExcelPasteExpenseProps {
  userId: string;
  onImportComplete: () => void;
}

export function ExcelPasteExpense({ userId, onImportComplete }: ExcelPasteExpenseProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [pastedData, setPastedData] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<string>("latam");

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
      
      // Livelo and Esfera have different format (4 columns vs 8 for others)
      const expectedColumns = (selectedAccount === 'livelo' || selectedAccount === 'esfera') ? 4 : 8;
      if (values.length < expectedColumns) {
        const format = (selectedAccount === 'livelo' || selectedAccount === 'esfera')
          ? '4 campos: data, destino, pontos, valor' 
          : '8 campos: data, destino, qtd pontos, cpm, valor, cpm custo, txemb, pax';
        errors.push(`Linha ${i + 1}: Dados insuficientes (precisa de ${format})`);
        continue;
      }
      
      // Mapear colunas baseado no programa selecionado
      // Formato: Data | Destino | Valor | Qtd Pontos | CPM Venda | CPM Custo | TxEmb | Pax
      let rawDate, destino, rawPontos, rawCpm, rawValor, rawCpmCusto, rawTxemb, rawPax;
      
      if (selectedAccount === 'livelo' || selectedAccount === 'esfera') {
        // Livelo/Esfera format: data, destino, valor, pontos
        rawDate = values[0].trim();
        destino = values[1].trim();
        rawValor = values[2].trim().replace(',', '.').replace('R$', '').replace(' ', '');
        rawPontos = values[3].trim().replace(/\./g, ''); // Remove pontos de milhares
        // Default values for Livelo/Esfera
        rawCpm = rawValor && parseInt(rawPontos) > 0 ? String(parseFloat(rawValor) / (parseInt(rawPontos) / 1000)) : "0";
        rawCpmCusto = "0";
        rawTxemb = "0";
        rawPax = "1";
      } else {
        // Standard format: data, destino, valor, qtd pontos, cpm venda, cpm custo, txemb, pax
        rawDate = values[0].trim();
        destino = values[1].trim();
        rawValor = values[2].trim().replace(',', '.').replace('R$', '').replace(' ', '');
        rawPontos = values[3].trim().replace(/\./g, ''); // Remove pontos de milhares
        rawCpm = values[4].trim().replace(',', '.').replace('R$', '').replace(' ', '');
        rawCpmCusto = values[5].trim().replace(',', '.').replace('R$', '').replace(' ', '');
        rawTxemb = values[6].trim().replace(',', '.').replace('R$', '').replace(' ', '');
        rawPax = values[7].trim();
      }
      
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
      
      if (!destino) {
        errors.push(`Linha ${i + 1}: Destino é obrigatório`);
        continue;
      }
      
      const pontos = parseInt(rawPontos);
      if (isNaN(pontos) || pontos <= 0) {
        errors.push(`Linha ${i + 1}: Pontos inválidos "${rawPontos}" (deve ser número inteiro positivo)`);
        continue;
      }
      
      const cpm = parseFloat(rawCpm);
      if (isNaN(cpm) || cpm < 0) {
        errors.push(`Linha ${i + 1}: CPM inválido "${rawCpm}" (deve ser número válido)`);
        continue;
      }
      
      const valor = parseFloat(rawValor);
      if (isNaN(valor) || valor < 0) {
        errors.push(`Linha ${i + 1}: Valor inválido "${rawValor}" (deve ser número válido)`);
        continue;
      }
      
      const cpmCusto = parseFloat(rawCpmCusto);
      if (isNaN(cpmCusto) || cpmCusto < 0) {
        errors.push(`Linha ${i + 1}: CPM Custo inválido "${rawCpmCusto}" (deve ser número válido)`);
        continue;
      }
      
      const txemb = parseFloat(rawTxemb);
      if (isNaN(txemb) || txemb < 0) {
        errors.push(`Linha ${i + 1}: TxEmb inválido "${rawTxemb}" (deve ser número válido)`);
        continue;
      }
      
      const pax = parseInt(rawPax);
      if (isNaN(pax) || pax < 0) {
        errors.push(`Linha ${i + 1}: Pax inválido "${rawPax}" (deve ser número inteiro não negativo)`);
        continue;
      }
      
      transactions.push({
        user_id: userId,
        transaction_date,
        source_destination: destino,
        amount: parseFloat(valor.toFixed(2)),
        quantity: pontos,
        cpm: parseFloat(cpm.toFixed(2)),
        cpm_custo: parseFloat(cpmCusto.toFixed(2)),
        txemb: parseFloat(txemb.toFixed(2)),
        pax: pax,
        transaction_type: 'expense',
        account: selectedAccount
      });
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
        .from("transactions")
        .insert(transactions);

      if (error) {
        throw error;
      }

      toast({
        title: "Importação concluída",
        description: `${transactions.length} transações de saída importadas${errors.length > 0 ? ` (${errors.length} erro(s) ignorados)` : ' com sucesso'}`,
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
          Colar Dados de Saída ({selectedAccount.toUpperCase()})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="account-select">Selecione o programa</Label>
          <Select value={selectedAccount} onValueChange={setSelectedAccount}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o programa" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="latam">LATAM</SelectItem>
              <SelectItem value="smiles">SMILES</SelectItem>
              <SelectItem value="azul">AZUL</SelectItem>
              <SelectItem value="livelo">LIVELO</SelectItem>
              <SelectItem value="esfera">ESFERA</SelectItem>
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
              <li>No Excel, selecione as colunas: <strong>Data | Destino | Valor | Qtd Pontos | CPM Venda | CPM Custo | TxEmb | Pax</strong></li>
              <li>Copie as células selecionadas (Ctrl+C)</li>
              <li>Cole aqui na caixa de texto (Ctrl+V)</li>
              <li>Clique em "Processar Dados"</li>
            </ol>
          </div>
          
          {(selectedAccount === 'livelo' || selectedAccount === 'esfera') ? (
            <>
              <div>
                <p className="font-medium mb-1">📋 Formato Livelo/Esfera (4 campos):</p>
                <div className="text-xs font-mono bg-muted p-2 rounded space-y-1">
                  <div><strong>Com tabs (Excel):</strong> 15/01/24	Resgate Hotel	1000.00	50000</div>
                  <div><strong>Separado por espaços:</strong> 14/04/25 passagem 500,00 25000</div>
                </div>
              </div>
              
              <div>
                <p className="font-medium mb-1">📝 Campos Livelo/Esfera:</p>
                <ul className="text-xs space-y-1 list-disc list-inside">
                  <li><strong>Data:</strong> dd/mm/aa ou dd/mm/aaaa</li>
                  <li><strong>Destino:</strong> descrição do resgate</li>
                  <li><strong>Valor:</strong> valor em reais</li>
                  <li><strong>Pontos:</strong> número inteiro (ex: 50000)</li>
                  <li><strong>CPM:</strong> calculado automaticamente</li>
                </ul>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="font-medium mb-1">📋 Formato esperado (8 campos):</p>
                <div className="text-xs font-mono bg-muted p-2 rounded space-y-1">
                  <div><strong>Com tabs (Excel):</strong> 15/01/24	Transfer Smiles	62.50	50000	1.25	1.20	5.00	2</div>
                  <div><strong>Separado por espaços:</strong> 14/04/25 latam 1,50 1000 1,50 1,40 0,50 1</div>
                </div>
              </div>
              
              <div>
                <p className="font-medium mb-1">📝 Campos obrigatórios para Saída:</p>
                <ul className="text-xs space-y-1 list-disc list-inside">
                  <li><strong>Data:</strong> dd/mm/aa ou dd/mm/aaaa</li>
                  <li><strong>Destino:</strong> descrição do destino da transferência</li>
                  <li><strong>Valor:</strong> valor total da transação em reais</li>
                  <li><strong>Qtd Pontos:</strong> número inteiro (ex: 50000)</li>
                  <li><strong>CPM Venda:</strong> custo por mil pontos de venda</li>
                  <li><strong>CPM Custo:</strong> custo por mil pontos (custo)</li>
                  <li><strong>TxEmb:</strong> taxa de embarque ou outras taxas</li>
                  <li><strong>Pax:</strong> número de passageiros (ex: 0, 1, 2)</li>
                </ul>
              </div>
            </>
          )}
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
            <p className="text-sm text-muted-foreground">Processando dados de saída...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}