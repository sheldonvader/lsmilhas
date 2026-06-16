-- Add bonus field to transactions table
ALTER TABLE public.transactions 
ADD COLUMN bonus numeric DEFAULT 1.0;

-- Update the existing calculate_cpm_for_income function to consider bonus
CREATE OR REPLACE FUNCTION public.calculate_cpm_for_income()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF NEW.transaction_type = 'income' THEN
    -- Calculate CPM considering bonus: amount / (quantity * bonus * 0.001)
    NEW.cpm = (NEW.amount / (NEW.quantity * COALESCE(NEW.bonus, 1.0))) * 1000;
  END IF;
  RETURN NEW;
END;
$function$;