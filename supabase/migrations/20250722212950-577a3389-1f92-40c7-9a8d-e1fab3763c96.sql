-- Create users table
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT,
  phone TEXT,
  address TEXT,
  birth_date DATE,
  plan_start_date DATE,
  subscription_club TEXT,
  card_used TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS but allow full access for now since we don't have auth
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow full access to users" ON public.users FOR ALL USING (true);

-- Create transactions table for both income and expense entries
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  transaction_date DATE NOT NULL,
  source_destination TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  quantity INTEGER NOT NULL,
  cpm DECIMAL(12,2) NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income', 'expense')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS but allow full access for now
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow full access to transactions" ON public.transactions FOR ALL USING (true);

-- Create a function to calculate cpm for income
CREATE OR REPLACE FUNCTION calculate_cpm_for_income() 
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.transaction_type = 'income' THEN
    NEW.cpm = (NEW.amount / NEW.quantity) * 1000;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a function to calculate amount for expenses
CREATE OR REPLACE FUNCTION calculate_amount_for_expense() 
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.transaction_type = 'expense' THEN
    NEW.amount = (NEW.cpm * NEW.quantity) / 1000;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER calculate_cpm_income
BEFORE INSERT OR UPDATE ON public.transactions
FOR EACH ROW
WHEN (NEW.transaction_type = 'income')
EXECUTE FUNCTION calculate_cpm_for_income();

CREATE TRIGGER calculate_amount_expense
BEFORE INSERT OR UPDATE ON public.transactions
FOR EACH ROW
WHEN (NEW.transaction_type = 'expense')
EXECUTE FUNCTION calculate_amount_for_expense();