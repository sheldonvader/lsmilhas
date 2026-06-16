-- Update the calculate_cpm_for_income function to apply bonus to quantity first
CREATE OR REPLACE FUNCTION public.calculate_cpm_for_income()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  final_quantity numeric;
BEGIN
  IF NEW.transaction_type = 'income' THEN
    -- Apply bonus to quantity first: quantity * (1 + bonus percentage)
    -- If bonus is 0.35 (35%), final quantity = quantity * 1.35
    final_quantity = NEW.quantity * (1 + COALESCE(NEW.bonus, 0.0));
    
    -- Calculate CPM: amount / (final_quantity * 0.001)
    NEW.cpm = NEW.amount / (final_quantity * 0.001);
  END IF;
  RETURN NEW;
END;
$function$;