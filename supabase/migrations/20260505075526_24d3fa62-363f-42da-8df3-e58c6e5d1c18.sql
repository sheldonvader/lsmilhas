
CREATE TABLE public.rented_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  person_name TEXT NOT NULL,
  cpf TEXT,
  phone TEXT,
  email TEXT,
  pix_key TEXT,
  pix_key_type TEXT,
  program TEXT NOT NULL,
  account_login TEXT,
  notes TEXT,
  contract_start_date DATE NOT NULL,
  contract_end_date DATE,
  contract_duration_months INTEGER,
  payment_type TEXT NOT NULL DEFAULT 'mensal',
  total_value NUMERIC NOT NULL DEFAULT 0,
  monthly_value NUMERIC NOT NULL DEFAULT 0,
  contract_status TEXT NOT NULL DEFAULT 'ativo',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.rented_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to rented_accounts"
ON public.rented_accounts FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.rented_account_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  rented_account_id UUID NOT NULL REFERENCES public.rented_accounts(id) ON DELETE CASCADE,
  user_id UUID,
  reference_month TEXT,
  due_date DATE NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'pendente',
  payment_date DATE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.rented_account_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to rented_account_payments"
ON public.rented_account_payments FOR ALL USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.update_rented_accounts_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_rented_accounts_updated
BEFORE UPDATE ON public.rented_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_rented_accounts_updated_at();

CREATE TRIGGER trg_rented_account_payments_updated
BEFORE UPDATE ON public.rented_account_payments
FOR EACH ROW EXECUTE FUNCTION public.update_rented_accounts_updated_at();

CREATE INDEX idx_rented_account_payments_account ON public.rented_account_payments(rented_account_id);
CREATE INDEX idx_rented_accounts_user ON public.rented_accounts(user_id);
