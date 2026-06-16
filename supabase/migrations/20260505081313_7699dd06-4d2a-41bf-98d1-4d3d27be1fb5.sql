
CREATE TABLE public.rented_people (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  person_name TEXT NOT NULL,
  pix_key TEXT,
  pix_key_type TEXT,
  phone TEXT,
  email TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.rented_people ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated full access to rented_people" ON public.rented_people
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_rented_people_updated
BEFORE UPDATE ON public.rented_people
FOR EACH ROW EXECUTE FUNCTION public.update_rented_accounts_updated_at();

ALTER TABLE public.rented_accounts ADD COLUMN person_id UUID REFERENCES public.rented_people(id) ON DELETE CASCADE;
CREATE INDEX idx_rented_accounts_person ON public.rented_accounts(person_id);
