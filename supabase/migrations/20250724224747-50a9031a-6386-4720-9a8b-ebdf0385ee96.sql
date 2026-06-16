-- Adicionar campos de senha para os programas Esfera, LATAM, Smiles e Azul
ALTER TABLE public.users 
ADD COLUMN esfera_senha TEXT,
ADD COLUMN latam_senha TEXT,
ADD COLUMN smiles_senha TEXT,
ADD COLUMN azul_senha TEXT;