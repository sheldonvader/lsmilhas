-- Adicionar campo para armazenar quantidade base (antes do bonus)
ALTER TABLE public.transactions 
ADD COLUMN base_quantity INTEGER DEFAULT NULL;

-- Criar índice para melhor performance
CREATE INDEX idx_transactions_base_quantity ON public.transactions(base_quantity);