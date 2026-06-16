
CREATE TABLE public.transacoes_milhas (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  data date NOT NULL,
  programa text NOT NULL DEFAULT 'LIVELO',
  tipo_transacao text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  valor_total numeric NOT NULL DEFAULT 0,
  quantidade_milhas integer NOT NULL DEFAULT 0,
  cpm numeric NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.transacoes_milhas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to transacoes_milhas"
  ON public.transacoes_milhas
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);
