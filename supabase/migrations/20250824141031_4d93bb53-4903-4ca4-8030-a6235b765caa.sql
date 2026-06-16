-- Create function to handle automatic transfers between accounts
CREATE OR REPLACE FUNCTION public.handle_transfer_transactions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  destination_user_id UUID;
  destination_account TEXT;
BEGIN
  -- Only process expense transactions
  IF NEW.transaction_type = 'expense' THEN
    
    -- Map destination based on source_destination field
    CASE LOWER(NEW.source_destination)
      WHEN 'latam' THEN
        destination_account := 'latam';
      WHEN 'azul' THEN
        destination_account := 'azul';
      WHEN 'smiles' THEN
        destination_account := 'smiles';
      WHEN 'livelo' THEN
        destination_account := 'livelo';
      WHEN 'esfera' THEN
        destination_account := 'esfera';
      ELSE
        destination_account := NULL;
    END CASE;
    
    -- Only proceed if we have a valid destination account
    IF destination_account IS NOT NULL THEN
      -- Find the destination user (motaangnes.lsmilhas@gmail.com)
      SELECT id INTO destination_user_id 
      FROM public.users 
      WHERE email = 'motaangnes.lsmilhas@gmail.com';
      
      -- Create the corresponding income transaction if destination user exists
      IF destination_user_id IS NOT NULL THEN
        INSERT INTO public.transactions (
          user_id,
          transaction_date,
          source_destination,
          amount,
          quantity,
          cpm,
          transaction_type,
          account
        ) VALUES (
          destination_user_id,
          NEW.transaction_date,
          'transferencia de ' || (SELECT email FROM public.users WHERE id = NEW.user_id),
          NEW.amount,
          NEW.quantity,
          NEW.cpm,
          'income',
          destination_account
        );
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger that fires after insert on transactions
CREATE TRIGGER trigger_handle_transfers
  AFTER INSERT ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_transfer_transactions();