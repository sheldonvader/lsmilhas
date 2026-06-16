CREATE TABLE public.cartoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  final TEXT,
  bandeira TEXT,
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.cartoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to cartoes"
ON public.cartoes
FOR ALL
USING (true)
WITH CHECK (true);

CREATE TRIGGER update_cartoes_updated_at
BEFORE UPDATE ON public.cartoes
FOR EACH ROW
EXECUTE FUNCTION public.update_clubes_milhas_updated_at();