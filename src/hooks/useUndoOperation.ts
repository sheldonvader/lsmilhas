import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type Operation = 
  | { type: 'insert'; table: 'transactions' | 'international_miles'; data: any }
  | { type: 'update'; table: 'transactions' | 'international_miles'; id: string; oldData: any }
  | { type: 'delete'; table: 'transactions' | 'international_miles'; data: any };

export function useUndoOperation() {
  const [lastOperation, setLastOperation] = useState<Operation | null>(null);

  const recordOperation = (operation: Operation) => {
    setLastOperation(operation);
  };

  const undoLastOperation = async () => {
    if (!lastOperation) {
      toast.error('Nenhuma operação para desfazer');
      return false;
    }

    try {
      switch (lastOperation.type) {
        case 'insert':
          // Desfaz inserção deletando o registro
          const { error: deleteError } = await supabase
            .from(lastOperation.table)
            .delete()
            .eq('id', lastOperation.data.id);

          if (deleteError) throw deleteError;
          toast.success('Inserção desfeita com sucesso');
          break;

        case 'update':
          // Desfaz atualização restaurando dados antigos
          const { error: updateError } = await supabase
            .from(lastOperation.table)
            .update(lastOperation.oldData)
            .eq('id', lastOperation.id);

          if (updateError) throw updateError;
          toast.success('Atualização desfeita com sucesso');
          break;

        case 'delete':
          // Desfaz deleção reinserindo o registro
          const { error: insertError } = await supabase
            .from(lastOperation.table)
            .insert(lastOperation.data);

          if (insertError) throw insertError;
          toast.success('Exclusão desfeita com sucesso');
          break;
      }

      setLastOperation(null);
      return true;
    } catch (error) {
      console.error('Erro ao desfazer operação:', error);
      toast.error('Erro ao desfazer operação');
      return false;
    }
  };

  const clearHistory = () => {
    setLastOperation(null);
  };

  return {
    lastOperation,
    recordOperation,
    undoLastOperation,
    clearHistory
  };
}
