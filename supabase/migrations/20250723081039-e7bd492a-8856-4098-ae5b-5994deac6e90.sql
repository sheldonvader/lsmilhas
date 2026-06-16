-- Adicionar campos para programa Livelo na tabela users
ALTER TABLE public.users ADD COLUMN livelo_login TEXT;
ALTER TABLE public.users ADD COLUMN livelo_senha TEXT;
ALTER TABLE public.users ADD COLUMN livelo_data_inicio DATE;
ALTER TABLE public.users ADD COLUMN livelo_clube_contratado TEXT;
ALTER TABLE public.users ADD COLUMN livelo_email_cadastrado TEXT;
ALTER TABLE public.users ADD COLUMN livelo_telefone_cadastrado TEXT;

-- Adicionar campos adicionais para outros programas
ALTER TABLE public.users ADD COLUMN esfera_login TEXT;
ALTER TABLE public.users ADD COLUMN esfera_data_inicio DATE;
ALTER TABLE public.users ADD COLUMN esfera_clube_contratado TEXT;
ALTER TABLE public.users ADD COLUMN esfera_email_cadastrado TEXT;
ALTER TABLE public.users ADD COLUMN esfera_telefone_cadastrado TEXT;

ALTER TABLE public.users ADD COLUMN latam_login TEXT;
ALTER TABLE public.users ADD COLUMN latam_data_inicio DATE;
ALTER TABLE public.users ADD COLUMN latam_clube_contratado TEXT;
ALTER TABLE public.users ADD COLUMN latam_email_cadastrado TEXT;
ALTER TABLE public.users ADD COLUMN latam_telefone_cadastrado TEXT;

ALTER TABLE public.users ADD COLUMN smiles_login TEXT;
ALTER TABLE public.users ADD COLUMN smiles_data_inicio DATE;
ALTER TABLE public.users ADD COLUMN smiles_clube_contratado TEXT;
ALTER TABLE public.users ADD COLUMN smiles_email_cadastrado TEXT;
ALTER TABLE public.users ADD COLUMN smiles_telefone_cadastrado TEXT;

ALTER TABLE public.users ADD COLUMN azul_login TEXT;
ALTER TABLE public.users ADD COLUMN azul_data_inicio DATE;
ALTER TABLE public.users ADD COLUMN azul_clube_contratado TEXT;
ALTER TABLE public.users ADD COLUMN azul_email_cadastrado TEXT;
ALTER TABLE public.users ADD COLUMN azul_telefone_cadastrado TEXT;

-- Remover campos antigos dos programas de milhas
ALTER TABLE public.users DROP COLUMN IF EXISTS esfera_email;
ALTER TABLE public.users DROP COLUMN IF EXISTS esfera_phone;
ALTER TABLE public.users DROP COLUMN IF EXISTS esfera_password;
ALTER TABLE public.users DROP COLUMN IF EXISTS latam_email;
ALTER TABLE public.users DROP COLUMN IF EXISTS latam_phone;
ALTER TABLE public.users DROP COLUMN IF EXISTS latam_password;
ALTER TABLE public.users DROP COLUMN IF EXISTS smiles_email;
ALTER TABLE public.users DROP COLUMN IF EXISTS smiles_phone;
ALTER TABLE public.users DROP COLUMN IF EXISTS smiles_password;
ALTER TABLE public.users DROP COLUMN IF EXISTS azul_email;
ALTER TABLE public.users DROP COLUMN IF EXISTS azul_phone;
ALTER TABLE public.users DROP COLUMN IF EXISTS azul_password;