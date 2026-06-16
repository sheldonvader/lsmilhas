
CREATE TABLE public.carry_over_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  account text NOT NULL,
  year integer NOT NULL,
  quantity numeric NOT NULL DEFAULT 0,
  value numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, account, year)
);

ALTER TABLE public.carry_over_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to carry_over_adjustments" ON public.carry_over_adjustments FOR ALL TO public USING (true) WITH CHECK (true);
