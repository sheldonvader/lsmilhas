
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS has_livelo boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_esfera boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_latam  boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_smiles boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_azul   boolean NOT NULL DEFAULT false;

-- Marca programas como ativos quando existir movimentação ou ajuste de carry-over
UPDATE public.users u SET has_livelo = true
WHERE EXISTS (SELECT 1 FROM public.transactions t WHERE t.user_id = u.id AND t.account = 'livelo')
   OR EXISTS (SELECT 1 FROM public.carry_over_adjustments c WHERE c.user_id = u.id AND c.account = 'livelo');

UPDATE public.users u SET has_esfera = true
WHERE EXISTS (SELECT 1 FROM public.transactions t WHERE t.user_id = u.id AND t.account = 'esfera')
   OR EXISTS (SELECT 1 FROM public.carry_over_adjustments c WHERE c.user_id = u.id AND c.account = 'esfera');

UPDATE public.users u SET has_latam = true
WHERE EXISTS (SELECT 1 FROM public.transactions t WHERE t.user_id = u.id AND t.account = 'latam')
   OR EXISTS (SELECT 1 FROM public.carry_over_adjustments c WHERE c.user_id = u.id AND c.account = 'latam');

UPDATE public.users u SET has_smiles = true
WHERE EXISTS (SELECT 1 FROM public.transactions t WHERE t.user_id = u.id AND t.account = 'smiles')
   OR EXISTS (SELECT 1 FROM public.carry_over_adjustments c WHERE c.user_id = u.id AND c.account = 'smiles');

UPDATE public.users u SET has_azul = true
WHERE EXISTS (SELECT 1 FROM public.transactions t WHERE t.user_id = u.id AND t.account = 'azul')
   OR EXISTS (SELECT 1 FROM public.carry_over_adjustments c WHERE c.user_id = u.id AND c.account = 'azul');
