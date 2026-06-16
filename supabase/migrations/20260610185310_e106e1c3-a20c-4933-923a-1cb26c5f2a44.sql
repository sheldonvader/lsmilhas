ALTER TABLE public.clubes_milhas
  ADD COLUMN IF NOT EXISTS data_vencimento date,
  ADD COLUMN IF NOT EXISTS data_proximo_pagamento date;