import { useState, useRef } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "./ui/use-toast";
import { Upload } from "lucide-react";

interface CsvImportProps {
  userId: string;
  onImportComplete: () => void;
}

export function CsvImport({ userId, onImportComplete }: CsvImportProps) {
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseCSV = (text: string) => {
    const lines = text.split('\n').filter(line => line.trim());
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    const transactions = [];
    const errors: string[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      if (values.length < 7) {
        errors.push(`Linha ${i + 1}: Dados insuficientes (mínimo 7 colunas)`);
        continue;
      }
      
      // Mapear colunas: data, origem_destino, valor, quantidade, cpm, tipo, conta
      const rawDate = values[0];
      const sourceDestination = values[1];
      const rawAmount = values[2].replace(',', '.');
      const rawQuantity = values[3];
      const rawCpm = values[4].replace(',', '.');
      const rawType = values[5].toLowerCase();
      const account = values[6].toLowerCase();
      
      // Validar e converter dados
      const transaction_date = rawDate.match(/^\d{4}-\d{2}-\d{2}$/) ? rawDate : null;
      const amount = parseFloat(rawAmount);
      const quantity = parseInt(rawQuantity);
      const cpm = parseFloat(rawCpm);
      const transaction_type = rawType === 'entrada' ? 'income' : rawType === 'saida' ? 'expense' : null;
      
      // Validar conta
      const validAccounts = ['livelo', 'latam', 'smiles', 'azul', 'esfera'];
      const validAccount = validAccounts.includes(account) ? account : 'livelo';
      
      if (!transaction_date) {
        errors.push(`Linha ${i + 1}: Data inválida (use formato YYYY-MM-DD)`);
        continue;
      }
      
      if (!sourceDestination) {
        errors.push(`Linha ${i + 1}: Origem/destino é obrigatório`);
        continue;
      }
      
      if (isNaN(amount) || amount <= 0) {
        errors.push(`Linha ${i + 1}: Valor inválido`);
        continue;
      }
      
      if (isNaN(quantity) || quantity <= 0) {
        errors.push(`Linha ${i + 1}: Quantidade inválida`);
        continue;
      }
      
      if (isNaN(cpm) || cpm <= 0) {
        errors.push(`Linha ${i + 1}: CPM inválido`);
        continue;
      }
      
      if (!transaction_type) {
        errors.push(`Linha ${i + 1}: Tipo deve ser 'entrada' ou 'saida'`);
        continue;
      }
      
      transactions.push({
        user_id: userId,
        transaction_date,
        source_destination: sourceDestination,
        amount,
        quantity,
        cpm,
        transaction_type,
        account: validAccount
      });
    }
    
    return { transactions, errors };
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      toast({
        title: "Erro",
        description: "Por favor, selecione um arquivo CSV válido",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const text = await file.text();
      const { transactions, errors } = parseCSV(text);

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
          description: "Nenhuma transação válida encontrada no arquivo CSV",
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
        description: `${transactions.length} transações importadas${errors.length > 0 ? ` (${errors.length} erro(s) ignorados)` : ' com sucesso'}`,
      });

      onImportComplete();
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao importar o arquivo CSV",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Importar CSV
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="csv-file">Arquivo CSV</Label>
          <Input
            id="csv-file"
            type="file"
            accept=".csv"
            ref={fileInputRef}
            onChange={handleFileUpload}
            disabled={isLoading}
          />
        </div>
        
        <div className="text-sm text-muted-foreground space-y-3">
          <div>
            <p className="font-medium mb-2">📋 Formato do CSV (7 colunas):</p>
            <p className="text-xs font-mono bg-muted p-2 rounded">data,origem_destino,valor,quantidade,cpm,tipo,conta</p>
          </div>
          
          <div>
            <p className="font-medium mb-1">✅ Exemplo correto:</p>
            <p className="text-xs font-mono bg-muted p-2 rounded">2024-01-15,Compra Online,100.50,50000,2.01,entrada,livelo</p>
          </div>
          
          <div>
            <p className="font-medium mb-1">📝 Regras importantes:</p>
            <ul className="text-xs space-y-1 list-disc list-inside">
              <li><strong>Data:</strong> formato YYYY-MM-DD (ex: 2024-01-15)</li>
              <li><strong>Valor:</strong> usar ponto ou vírgula como decimal</li>
              <li><strong>Tipo:</strong> 'entrada' ou 'saida'</li>
              <li><strong>Conta:</strong> livelo, latam, smiles, azul ou esfera</li>
              <li><strong>Cabeçalho:</strong> primeira linha será ignorada</li>
            </ul>
          </div>
        </div>
        
        {isLoading && (
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Importando...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}