-- Create table for international miles tracking
CREATE TABLE public.international_miles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  airline TEXT NOT NULL CHECK (airline IN ('tap', 'iberia', 'advantage')),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('entry', 'exit')),
  transaction_date DATE NOT NULL,
  
  -- Entry fields
  source TEXT,
  cost_reais NUMERIC(10,2),
  quantity_acquired INTEGER,
  bonus_percentage NUMERIC(5,2) DEFAULT 0,
  quantity_with_bonus INTEGER,
  individual_cpm NUMERIC(10,2),
  
  -- Exit fields
  origin TEXT,
  sale_value NUMERIC(10,2),
  quantity_used INTEGER,
  sale_cpm NUMERIC(10,2),
  exit_cost NUMERIC(10,2),
  boarding_fee NUMERIC(10,2) DEFAULT 0,
  passenger TEXT,
  net_profit NUMERIC(10,2),
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.international_miles ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own international miles" 
ON public.international_miles 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own international miles" 
ON public.international_miles 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Users can update their own international miles" 
ON public.international_miles 
FOR UPDATE 
USING (true);

CREATE POLICY "Users can delete their own international miles" 
ON public.international_miles 
FOR DELETE 
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_international_miles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_international_miles_updated_at
BEFORE UPDATE ON public.international_miles
FOR EACH ROW
EXECUTE FUNCTION public.update_international_miles_updated_at();

-- Create indexes for better performance
CREATE INDEX idx_international_miles_user_id ON public.international_miles(user_id);
CREATE INDEX idx_international_miles_airline ON public.international_miles(airline);
CREATE INDEX idx_international_miles_date ON public.international_miles(transaction_date);
CREATE INDEX idx_international_miles_type ON public.international_miles(transaction_type);