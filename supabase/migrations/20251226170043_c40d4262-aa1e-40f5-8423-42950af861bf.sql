-- Add All Accor program fields to users table (same structure as Livelo)
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS allaccor_login text,
ADD COLUMN IF NOT EXISTS allaccor_senha text,
ADD COLUMN IF NOT EXISTS allaccor_data_inicio date,
ADD COLUMN IF NOT EXISTS allaccor_clube_contratado text,
ADD COLUMN IF NOT EXISTS allaccor_email_cadastrado text,
ADD COLUMN IF NOT EXISTS allaccor_telefone_cadastrado text;