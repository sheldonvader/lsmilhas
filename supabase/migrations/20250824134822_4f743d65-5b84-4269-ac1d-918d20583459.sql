-- Add account/program field to transactions table
ALTER TABLE public.transactions 
ADD COLUMN account TEXT NOT NULL DEFAULT 'livelo';

-- Add check constraint to ensure valid account values
ALTER TABLE public.transactions 
ADD CONSTRAINT check_valid_account 
CHECK (account IN ('livelo', 'azul', 'smiles', 'latam', 'esfera'));