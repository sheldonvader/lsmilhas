-- Fix security issue: Add search_path parameter to functions
CREATE OR REPLACE FUNCTION calculate_cpm_for_income() 
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.transaction_type = 'income' THEN
    NEW.cpm = (NEW.amount / NEW.quantity) * 1000;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

CREATE OR REPLACE FUNCTION calculate_amount_for_expense() 
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.transaction_type = 'expense' THEN
    NEW.amount = (NEW.cpm * NEW.quantity) / 1000;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';