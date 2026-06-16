-- Add new fields to users table
ALTER TABLE public.users 
ADD COLUMN cpf TEXT,
ADD COLUMN mother_name TEXT,
ADD COLUMN father_name TEXT;