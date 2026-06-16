
-- Helper: replace permissive policies with authenticated-only across all tables

-- transactions
DROP POLICY IF EXISTS "Allow full access to transactions" ON public.transactions;
CREATE POLICY "Authenticated full access to transactions" ON public.transactions
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- international_miles (4 separate policies)
DROP POLICY IF EXISTS "Users can create their own international miles" ON public.international_miles;
DROP POLICY IF EXISTS "Users can delete their own international miles" ON public.international_miles;
DROP POLICY IF EXISTS "Users can update their own international miles" ON public.international_miles;
DROP POLICY IF EXISTS "Users can view their own international miles" ON public.international_miles;
CREATE POLICY "Authenticated full access to international_miles" ON public.international_miles
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- sellers
DROP POLICY IF EXISTS "Allow full access to sellers" ON public.sellers;
CREATE POLICY "Authenticated full access to sellers" ON public.sellers
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- flight_quotes
DROP POLICY IF EXISTS "Allow full access to flight_quotes" ON public.flight_quotes;
CREATE POLICY "Authenticated full access to flight_quotes" ON public.flight_quotes
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- clubes_milhas
DROP POLICY IF EXISTS "Allow full access to clubes_milhas" ON public.clubes_milhas;
CREATE POLICY "Authenticated full access to clubes_milhas" ON public.clubes_milhas
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- transacoes_milhas
DROP POLICY IF EXISTS "Allow full access to transacoes_milhas" ON public.transacoes_milhas;
CREATE POLICY "Authenticated full access to transacoes_milhas" ON public.transacoes_milhas
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- carry_over_adjustments
DROP POLICY IF EXISTS "Allow full access to carry_over_adjustments" ON public.carry_over_adjustments;
CREATE POLICY "Authenticated full access to carry_over_adjustments" ON public.carry_over_adjustments
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- user_point_programs
DROP POLICY IF EXISTS "Allow full access to user_point_programs" ON public.user_point_programs;
CREATE POLICY "Authenticated full access to user_point_programs" ON public.user_point_programs
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- cpm_cia_research
DROP POLICY IF EXISTS "Allow full access to cpm_cia_research" ON public.cpm_cia_research;
CREATE POLICY "Authenticated full access to cpm_cia_research" ON public.cpm_cia_research
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- cartoes
DROP POLICY IF EXISTS "Allow full access to cartoes" ON public.cartoes;
CREATE POLICY "Authenticated full access to cartoes" ON public.cartoes
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- cpm_market_reference
DROP POLICY IF EXISTS "Allow full access to cpm_market_reference" ON public.cpm_market_reference;
CREATE POLICY "Authenticated full access to cpm_market_reference" ON public.cpm_market_reference
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- users
DROP POLICY IF EXISTS "Allow full access to users" ON public.users;
CREATE POLICY "Authenticated full access to users" ON public.users
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- rented_accounts
DROP POLICY IF EXISTS "Allow full access to rented_accounts" ON public.rented_accounts;
CREATE POLICY "Authenticated full access to rented_accounts" ON public.rented_accounts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- rented_account_payments
DROP POLICY IF EXISTS "Allow full access to rented_account_payments" ON public.rented_account_payments;
CREATE POLICY "Authenticated full access to rented_account_payments" ON public.rented_account_payments
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
