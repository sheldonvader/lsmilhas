ALTER TABLE public.transactions
ADD COLUMN IF NOT EXISTS transfer_group_id uuid,
ADD COLUMN IF NOT EXISTS auto_generated boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_transactions_transfer_group_id
ON public.transactions(transfer_group_id)
WHERE transfer_group_id IS NOT NULL;