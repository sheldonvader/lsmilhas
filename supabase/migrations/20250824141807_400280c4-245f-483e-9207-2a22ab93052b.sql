-- Update function to show origin account name instead of user email
CREATE OR REPLACE FUNCTION public.handle_transfer_transactions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  destination_user_id UUID;
  destination_account TEXT;
  origin_account TEXT;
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
    
    -- Map origin account name based on the account field
    CASE NEW.account
      WHEN 'latam' THEN
        origin_account := 'LATAM';
      WHEN 'azul' THEN
        origin_account := 'Azul';
      WHEN 'smiles' THEN
        origin_account := 'Smiles';
      WHEN 'livelo' THEN
        origin_account := 'Livelo';
      WHEN 'esfera' THEN
        origin_account := 'Esfera';
      ELSE
        origin_account := 'Transferência';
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
          origin_account,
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