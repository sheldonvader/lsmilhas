ALTER TABLE public.clubes_milhas
ADD COLUMN IF NOT EXISTS verificado_site boolean NOT NULL DEFAULT false;