-- Adicionar campos de verificação para cada programa de fidelidade
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS latam_verificado boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS smiles_verificado boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS azul_verificado boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS livelo_verificado boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS esfera_verificado boolean DEFAULT false;

-- Adicionar comentário explicativo
COMMENT ON COLUMN public.users.latam_verificado IS 'Indica se o saldo da conta Latam está verificado e corresponde ao site';
COMMENT ON COLUMN public.users.smiles_verificado IS 'Indica se o saldo da conta Smiles está verificado e corresponde ao site';
COMMENT ON COLUMN public.users.azul_verificado IS 'Indica se o saldo da conta Azul está verificado e corresponde ao site';
COMMENT ON COLUMN public.users.livelo_verificado IS 'Indica se o saldo da conta Livelo está verificado e corresponde ao site';
COMMENT ON COLUMN public.users.esfera_verificado IS 'Indica se o saldo da conta Esfera está verificado e corresponde ao site';