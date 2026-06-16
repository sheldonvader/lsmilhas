-- Remove o trigger que estava duplicando transações para outra conta
DROP TRIGGER IF EXISTS trigger_handle_transfers ON public.transactions;

-- Remove a função associada
DROP FUNCTION IF EXISTS public.handle_transfer_transactions();