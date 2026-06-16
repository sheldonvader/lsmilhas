
CREATE TABLE public.clubes_milhas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  programa_milhas TEXT NOT NULL,
  valor_clube NUMERIC NOT NULL DEFAULT 0,
  dia_vencimento INTEGER NOT NULL DEFAULT 1,
  cartao_nome TEXT,
  cartao_final TEXT,
  status_pagamento_mes TEXT NOT NULL DEFAULT 'PENDENTE',
  data_pagamento DATE,
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.clubes_milhas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to clubes_milhas" ON public.clubes_milhas FOR ALL TO public USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.update_clubes_milhas_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_clubes_milhas_updated_at
  BEFORE UPDATE ON public.clubes_milhas
  FOR EACH ROW EXECUTE FUNCTION public.update_clubes_milhas_updated_at();
