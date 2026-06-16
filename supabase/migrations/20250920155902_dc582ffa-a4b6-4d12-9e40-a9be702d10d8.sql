-- Add new fields to international_miles table for enhanced exit tracking
ALTER TABLE public.international_miles 
ADD COLUMN IF NOT EXISTS cost_cpm numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS cost_value numeric DEFAULT 0;

-- Update existing records to have default values
UPDATE public.international_miles 
SET cost_cpm = 0, cost_value = 0 
WHERE cost_cpm IS NULL OR cost_value IS NULL;