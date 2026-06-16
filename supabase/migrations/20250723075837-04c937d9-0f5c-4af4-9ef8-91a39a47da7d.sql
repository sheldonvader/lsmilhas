-- Adicionar campos para programas de milhas na tabela users
ALTER TABLE public.users ADD COLUMN esfera_email TEXT;
ALTER TABLE public.users ADD COLUMN esfera_phone TEXT;
ALTER TABLE public.users ADD COLUMN esfera_password TEXT;

ALTER TABLE public.users ADD COLUMN latam_email TEXT;
ALTER TABLE public.users ADD COLUMN latam_phone TEXT;
ALTER TABLE public.users ADD COLUMN latam_password TEXT;

ALTER TABLE public.users ADD COLUMN smiles_email TEXT;
ALTER TABLE public.users ADD COLUMN smiles_phone TEXT;
ALTER TABLE public.users ADD COLUMN smiles_password TEXT;

ALTER TABLE public.users ADD COLUMN azul_email TEXT;
ALTER TABLE public.users ADD COLUMN azul_phone TEXT;
ALTER TABLE public.users ADD COLUMN azul_password TEXT;