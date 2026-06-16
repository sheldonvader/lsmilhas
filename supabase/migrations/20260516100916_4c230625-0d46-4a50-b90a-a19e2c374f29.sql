ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS is_installment_purchase boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS card_used text,
  ADD COLUMN IF NOT EXISTS installments_count integer,
  ADD COLUMN IF NOT EXISTS original_purchase_amount numeric,
  ADD COLUMN IF NOT EXISTS installment_anticipation_discount numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_paid_amount numeric;

ALTER TABLE public.international_miles
  ADD COLUMN IF NOT EXISTS is_installment_purchase boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS card_used text,
  ADD COLUMN IF NOT EXISTS installments_count integer,
  ADD COLUMN IF NOT EXISTS original_purchase_amount numeric,
  ADD COLUMN IF NOT EXISTS installment_anticipation_discount numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_paid_amount numeric;