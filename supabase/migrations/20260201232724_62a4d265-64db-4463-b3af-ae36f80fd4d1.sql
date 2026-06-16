-- Create sellers table
CREATE TABLE public.sellers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.sellers ENABLE ROW LEVEL SECURITY;

-- Create policy for full access
CREATE POLICY "Allow full access to sellers"
ON public.sellers
FOR ALL
USING (true);

-- Add seller_id column to transactions table
ALTER TABLE public.transactions 
ADD COLUMN seller_id UUID REFERENCES public.sellers(id);