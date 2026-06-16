-- Add observation field to transactions table
ALTER TABLE public.transactions 
ADD COLUMN observation TEXT;