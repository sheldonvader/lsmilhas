import { useState, useRef } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "./ui/use-toast";
import { Upload, Download } from "lucide-react";

interface CsvImportLiveloProps {
  userId: string;
  onImportComplete: () => void;
}

export function CsvImportLivelo({ userId, onImportComplete }: CsvImportLiveloProps) {
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseLiveloCSV = (text: string) => {
    const lines = text.split('\n').filter(line => line.trim());
    
    const transactions = [];
    const errors: string[] = [];
    
    // Ignorar cabeçalho se existir
    const startIndex = lines[0].includes('data') || lines[0].includes('Data') ? 1 : 0;
    
    for (let i = startIndex; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      if (values.length < 4) {
        errors.push(`Linha ${i + 1}: Dados insuficientes (precisa de 4 colunas)`);
        continue;
      }
      
      // Mapear colunas: data (dd/mm/aa), origem, pontos, valor
      const rawDate = values[0].trim();
      const origem = values[1].trim();
      const rawPontos = values[2].trim();
      const rawValor = values[3].trim().replace(',', '.').replace('R$', '').replace(' ', '');
      
      // Converter data de dd/mm/aa para YYYY-MM-DD
      let transaction_date = null;
      if (rawDate.match(/^\d{1,2}\/\d{1,2}\/\d{2,4}$/)) {
        const [day, month, year] = rawDate.split('/');
        const fullYear = year.length === 2 ? `20${year}` : year;
        transaction_date = `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      } else {
        errors.push(`Linha ${i + 1}: Data inválida (use formato dd/mm/aa ou dd/mm/aaaa)`);
        continue;
      }
      
      if (!origem) {
        errors.push(`Linha ${i + 1}: Origem é obrigatória`);
        continue;
      }
      
      const pontos = parseInt(rawPontos);
      if (isNaN(pontos) || pontos <= 0) {
        errors.push(`Linha ${i + 1}: Pontos inválidos (deve ser número inteiro positivo)`);
        continue;
      }
      
      const valor = parseFloat(rawValor);
      if (isNaN(valor) || valor <= 0) {
        errors.push(`Linha ${i + 1}: Valor inválido (deve ser número positivo)`);
        continue;
      }
      
      // Calcular CPM automaticamente: valor / (pontos / 1000)
      const cpm = valor / (pontos / 1000);
      
      transactions.push({
        user_id: userId,
        transaction_date,
        source_destination: origem,
        amount: valor,
        quantity: pontos,
        cpm: parseFloat(cpm.toFixed(2)),
        transaction_type: 'income',
        account: 'livelo'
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
      const { transactions, errors } = parseLiveloCSV(text);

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
        description: `${transactions.length} transações Livelo importadas${errors.length > 0 ? ` (${errors.length} erro(s) ignorados)` : ' com sucesso'}`,
      });

      onImportComplete();
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao importar o arquivo CSV da Livelo",
        variant: "destructive",
      });
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = "data,origem,pontos,valor\n15/01/24,Compra Online,50000,100.50\n20/01/24,Transferência Bancária,25000,52.25";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'template_livelo.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="w-full max-w-lg mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Importar Pontos Livelo
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="csv-file-livelo">Arquivo CSV da Livelo</Label>
          <Input
            id="csv-file-livelo"
            type="file"
            accept=".csv"
            ref={fileInputRef}
            onChange={handleFileUpload}
            disabled={isLoading}
          />
        </div>
        
        <div className="text-sm text-muted-foreground space-y-3">
          <div>
            <p className="font-medium mb-2">🎯 Formato específico da Livelo (4 colunas):</p>
            <p className="text-xs font-mono bg-muted p-2 rounded">data,origem,pontos,valor</p>
          </div>
          
          <div>
            <p className="font-medium mb-1">✅ Exemplo correto:</p>
            <p className="text-xs font-mono bg-muted p-2 rounded">15/01/24,Compra Online,50000,100.50</p>
          </div>
          
          <div>
            <p className="font-medium mb-1">📝 Regras específicas da Livelo:</p>
            <ul className="text-xs space-y-1 list-disc list-inside">
              <li><strong>Data:</strong> dd/mm/aa ou dd/mm/aaaa (ex: 15/01/24)</li>
              <li><strong>Origem:</strong> descrição da transação</li>
              <li><strong>Pontos:</strong> número inteiro (ex: 50000)</li>
              <li><strong>Valor:</strong> em reais, pode usar vírgula (ex: 100,50)</li>
              <li><strong>CPM:</strong> calculado automaticamente</li>
            </ul>
          </div>
        </div>
        
        <Button 
          variant="outline" 
          onClick={downloadTemplate}
          className="w-full"
          type="button"
        >
          <Download className="h-4 w-4 mr-2" />
          Baixar Modelo CSV
        </Button>
        
        {isLoading && (
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Importando transações da Livelo...</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}