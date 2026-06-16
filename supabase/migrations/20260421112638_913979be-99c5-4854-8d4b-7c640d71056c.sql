-- Tabela de pesquisas de CPM da Cia
CREATE TABLE public.cpm_cia_research (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  search_date date NOT NULL DEFAULT CURRENT_DATE,
  airline text NOT NULL,
  origin text,
  destination text,
  departure_date date,
  return_date date,
  trip_type text DEFAULT 'ida',
  cash_price numeric NOT NULL DEFAULT 0,
  boarding_tax numeric NOT NULL DEFAULT 0,
  miles_price numeric NOT NULL DEFAULT 0,
  passengers integer NOT NULL DEFAULT 1,
  cabin_class text DEFAULT 'economica',
  notes text,
  net_value numeric,
  cpm_company numeric,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.cpm_cia_research ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to cpm_cia_research"
  ON public.cpm_cia_research FOR ALL
  USING (true) WITH CHECK (true);

-- Trigger para calcular net_value e cpm_company
CREATE OR REPLACE FUNCTION public.calculate_cpm_cia_research()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.net_value = COALESCE(NEW.cash_price, 0) - COALESCE(NEW.boarding_tax, 0);
  IF COALESCE(NEW.miles_price, 0) > 0 THEN
    NEW.cpm_company = NEW.net_value / (NEW.miles_price / 1000.0);
  ELSE
    NEW.cpm_company = 0;
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_calculate_cpm_cia_research
  BEFORE INSERT OR UPDATE ON public.cpm_cia_research
  FOR EACH ROW EXECUTE FUNCTION public.calculate_cpm_cia_research();

-- Tabela de referência de mercado (balcão)
CREATE TABLE public.cpm_market_reference (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_date date NOT NULL DEFAULT CURRENT_DATE,
  airline text NOT NULL,
  market_cpm numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.cpm_market_reference ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to cpm_market_reference"
  ON public.cpm_market_reference FOR ALL
  USING (true) WITH CHECK (true);

CREATE INDEX idx_cpm_cia_research_date ON public.cpm_cia_research(search_date DESC);
CREATE INDEX idx_cpm_cia_research_airline ON public.cpm_cia_research(airline);
CREATE INDEX idx_cpm_market_ref_date_airline ON public.cpm_market_reference(ref_date DESC, airline);