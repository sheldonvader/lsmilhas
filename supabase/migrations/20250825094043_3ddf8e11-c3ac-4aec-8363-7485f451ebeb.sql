-- Add new fields for transaction details specific to sales operations
ALTER TABLE public.transactions 
ADD COLUMN txemb numeric DEFAULT 0,
ADD COLUMN pax integer DEFAULT 1;