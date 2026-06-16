-- Add cpm_custo field for cost calculation in expense transactions
ALTER TABLE public.transactions 
ADD COLUMN cpm_custo numeric DEFAULT 0;