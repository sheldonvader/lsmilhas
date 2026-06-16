-- Tabela de controle de programas de pontos por usuário
CREATE TABLE public.user_point_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  program_name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, program_name)
);

CREATE INDEX idx_user_point_programs_user ON public.user_point_programs(user_id);

ALTER TABLE public.user_point_programs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to user_point_programs"
ON public.user_point_programs
FOR ALL
USING (true)
WITH CHECK (true);

CREATE TRIGGER update_user_point_programs_updated_at
BEFORE UPDATE ON public.user_point_programs
FOR EACH ROW
EXECUTE FUNCTION public.update_clubes_milhas_updated_at();

-- Seed inicial: garantir Livelo e Esfera para todos os usuários existentes
INSERT INTO public.user_point_programs (user_id, program_name, is_active)
SELECT u.id, 'livelo', true FROM public.users u
ON CONFLICT (user_id, program_name) DO NOTHING;

INSERT INTO public.user_point_programs (user_id, program_name, is_active)
SELECT u.id, 'esfera', true FROM public.users u
ON CONFLICT (user_id, program_name) DO NOTHING;

-- Sheldon mantém All Accor ativo
INSERT INTO public.user_point_programs (user_id, program_name, is_active)
SELECT u.id, 'allaccor', true
FROM public.users u
WHERE LOWER(COALESCE(u.nome_completo, '')) LIKE '%sheldon%'
ON CONFLICT (user_id, program_name) DO NOTHING;