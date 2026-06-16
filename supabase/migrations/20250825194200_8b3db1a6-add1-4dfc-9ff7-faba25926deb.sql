-- Atualizar função para não aplicar bonus na Livelo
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
    -- Para Livelo, não aplicar bonus (usar quantidade original)
    -- Para outras contas (Latam, Smiles, Azul), aplicar bonus se houver
    IF NEW.account = 'livelo' THEN
      final_quantity = NEW.quantity;
    ELSE
      -- Aplicar bonus para outras contas: quantity * (1 + bonus percentage)
      final_quantity = NEW.quantity * (1 + COALESCE(NEW.bonus, 0.0));
    END IF;
    
    -- Calcular CPM: amount / (final_quantity * 0.001)
    NEW.cpm = NEW.amount / (final_quantity * 0.001);
  END IF;
  RETURN NEW;
END;
$function$