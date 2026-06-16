
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS c6_login text,
  ADD COLUMN IF NOT EXISTS c6_senha text,
  ADD COLUMN IF NOT EXISTS c6_data_inicio date,
  ADD COLUMN IF NOT EXISTS c6_clube_contratado text,
  ADD COLUMN IF NOT EXISTS c6_email_cadastrado text,
  ADD COLUMN IF NOT EXISTS c6_telefone_cadastrado text,
  ADD COLUMN IF NOT EXISTS c6_comentario text,
  ADD COLUMN IF NOT EXISTS c6_verificado boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS uau_login text,
  ADD COLUMN IF NOT EXISTS uau_senha text,
  ADD COLUMN IF NOT EXISTS uau_data_inicio date,
  ADD COLUMN IF NOT EXISTS uau_clube_contratado text,
  ADD COLUMN IF NOT EXISTS uau_email_cadastrado text,
  ADD COLUMN IF NOT EXISTS uau_telefone_cadastrado text,
  ADD COLUMN IF NOT EXISTS uau_comentario text,
  ADD COLUMN IF NOT EXISTS uau_verificado boolean DEFAULT false;
