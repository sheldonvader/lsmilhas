import { useState } from "react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ClipboardPaste, FileSpreadsheet } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

interface ExcelPasteIncomeProps {
  userId: string;
  onImportComplete: () => void;
}

export function ExcelPasteIncome({ userId, onImportComplete }: ExcelPasteIncomeProps) {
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
      
      // Livelo has different format (4 columns vs 5+ for others)
      const expectedColumns = selectedAccount === 'livelo' ? 4 : 4; // Both need at least 4
      if (values.length < expectedColumns) {
        const format = selectedAccount === 'livelo' ? 'data, origem, pontos, valor' : 'data, origem, pontos, valor, bonus';
        errors.push(`Linha ${i + 1}: Dados insuficientes (precisa de: ${format})`);
        continue;
      }
      
      // Mapear colunas baseado no programa selecionado
      // Formato: Data | Origem | Valor | Pontos | Bonus
      let rawDate, origem, rawPontos, rawValor, rawBonus;
      
      if (selectedAccount === 'livelo') {
        // Livelo format: data, origem, valor, pontos
        rawDate = values[0].trim();
        origem = values[1].trim();
        rawValor = values[2].trim().replace(',', '.').replace('R$', '').replace(' ', '');
        rawPontos = values[3].trim().replace(/\./g, ''); // Remove pontos de milhares
        rawBonus = "0"; // Livelo não tem bonus - pontos já são finais
      } else {
        // Standard format: data, origem, valor, pontos, bonus
        rawDate = values[0].trim();
        origem = values[1].trim();
        rawValor = values[2].trim().replace(',', '.').replace('R$', '').replace(' ', '');
        rawPontos = values[3].trim().replace(/\./g, ''); // Remove pontos de milhares
        rawBonus = values.length > 4 ? values[4].trim().replace(',', '.') : "0";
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
      
      if (!origem) {
        errors.push(`Linha ${i + 1}: Origem é obrigatória`);
        continue;
      }
      
      const pontos = parseInt(rawPontos);
      if (isNaN(pontos) || pontos <= 0) {
        errors.push(`Linha ${i + 1}: Pontos inválidos "${rawPontos}" (deve ser número inteiro positivo)`);
        continue;
      }
      
      const valor = parseFloat(rawValor);
      if (isNaN(valor) || valor < 0) {
        errors.push(`Linha ${i + 1}: Valor inválido "${rawValor}" (deve ser número válido)`);
        continue;
      }
      
      const bonus = parseFloat(rawBonus);
      if (isNaN(bonus) || bonus < 0) {
        errors.push(`Linha ${i + 1}: Bonus inválido "${rawBonus}" (deve ser número válido ou 0)`);
        continue;
      }
      
      // Converter bonus de percentual para decimal
      // Usuário digita 35 (significa 35%), salva como 0.35
      const bonusDecimal = bonus / 100;
      
      // Calcular pontos + bonus automaticamente
      // Ex: 45000 pontos com bonus 35 (35%) -> bonusDecimal = 0.35 -> 45000 * (1 + 0.35) = 60750
      const finalQuantity = bonusDecimal === 0 ? pontos : Math.round(pontos * (1 + bonusDecimal));
      
      console.log(`Linha ${i + 1}: pontos=${pontos}, bonus=${bonus}%, bonusDecimal=${bonusDecimal}, finalQuantity=${finalQuantity}`);
      
      // Calcular CPM automaticamente: valor / (finalQuantity / 1000) - apenas se valor > 0
      const cpm = valor > 0 ? valor / (finalQuantity / 1000) : 0;
      
      const transactionData = {
        user_id: userId,
        transaction_date,
        source_destination: origem,
        amount: valor,
        base_quantity: pontos, // Quantidade original antes do bonus
        quantity: finalQuantity, // Quantidade já calculada com bonus
        cpm: parseFloat(cpm.toFixed(2)),
        bonus: bonusDecimal, // Salva no formato decimal (0.35 para 35%)
        transaction_type: 'income',
        account: selectedAccount
      };
      
      console.log(`Salvando transação:`, transactionData);
      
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
        .from("transactions")
        .insert(transactions);

      if (error) {
        throw error;
      }

      toast({
        title: "Importação concluída",
        description: `${transactions.length} transações de entrada importadas${errors.length > 0 ? ` (${errors.length} erro(s) ignorados)` : ' com sucesso'}`,
      });

      onImportComplete();
      setPastedData("");
      
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao processar os dados de entrada",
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
          Colar Dados de Entrada ({selectedAccount.toUpperCase()})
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
              <li>No Excel, selecione as colunas: <strong>Data | Origem | Valor | Pontos | Bonus</strong></li>
              <li>Copie as células selecionadas (Ctrl+C)</li>
              <li>Cole aqui na caixa de texto (Ctrl+V)</li>
              <li>Clique em "Processar Dados"</li>
            </ol>
          </div>
          
          {selectedAccount === 'livelo' ? (
            <>
              <div>
                <p className="font-medium mb-1">📋 Formato Livelo (4 colunas):</p>
                <div className="text-xs font-mono bg-muted p-2 rounded space-y-1">
                  <div><strong>Com tabs (Excel):</strong> 15/01/24	Compra Online	100.50	50000</div>
                  <div><strong>Separado por espaços:</strong> 14/04/25 compra 42,00 1000</div>
                </div>
              </div>
              
              <div>
                <p className="font-medium mb-1">📝 Regras Livelo:</p>
                <ul className="text-xs space-y-1 list-disc list-inside">
                  <li><strong>Data:</strong> dd/mm/aa ou dd/mm/aaaa</li>
                  <li><strong>Origem:</strong> descrição da transação</li>
                  <li><strong>Valor:</strong> em reais, pode usar vírgula</li>
                  <li><strong>Pontos:</strong> número inteiro (ex: 50000)</li>
                  <li><strong>CPM:</strong> calculado automaticamente</li>
                </ul>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="font-medium mb-1">📋 Formatos aceitos:</p>
                <div className="text-xs font-mono bg-muted p-2 rounded space-y-1">
                  <div><strong>Com tabs (Excel):</strong> 15/01/24	Compra Online	100.50	50000	35</div>
                  <div><strong>Separado por espaços:</strong> 14/04/25 compra 42,00 1000 50</div>
                  <div><strong>Sem bonus:</strong> 14/04/25 saldo 0,00 16480 0</div>
                </div>
              </div>
              
              <div>
                <p className="font-medium mb-1">📝 Regras de Entrada (Latam/Smiles/Azul):</p>
                <ul className="text-xs space-y-1 list-disc list-inside">
                  <li><strong>Data:</strong> dd/mm/aa ou dd/mm/aaaa</li>
                  <li><strong>Origem:</strong> descrição da transação</li>
                  <li><strong>Valor:</strong> em reais, pode usar vírgula</li>
                  <li><strong>Pontos:</strong> número inteiro base (ex: 50000)</li>
                  <li><strong>Bonus:</strong> 35 = 35% adicional | 100 = 100% | 0 = sem bonus</li>
                  <li><strong>Pontos Finais:</strong> calculado automaticamente (base + bonus)</li>
                  <li><strong>CPM:</strong> valor ÷ (pontos finais ÷ 1000)</li>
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
            <p className="text-sm text-muted-foreground">Processando dados de entrada...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}