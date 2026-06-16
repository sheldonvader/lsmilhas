
-- Create flight_quotes table for storing Smiles CPM lookups
CREATE TABLE public.flight_quotes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  program TEXT NOT NULL DEFAULT 'smiles',
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  depart_date DATE NOT NULL,
  cabin TEXT NOT NULL DEFAULT 'economy',
  trip_type TEXT NOT NULL DEFAULT 'oneway',
  adults INTEGER NOT NULL DEFAULT 1,
  miles INTEGER NOT NULL,
  cash_total NUMERIC NOT NULL,
  taxes NUMERIC NOT NULL DEFAULT 0,
  net_cash NUMERIC NOT NULL,
  cpm NUMERIC NOT NULL,
  captured_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.flight_quotes ENABLE ROW LEVEL SECURITY;

-- Allow full access (matching existing pattern in project)
CREATE POLICY "Allow full access to flight_quotes"
  ON public.flight_quotes
  FOR ALL
  USING (true);
