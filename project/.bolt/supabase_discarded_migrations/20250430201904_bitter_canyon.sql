/*
  # Add funding rounds column

  1. Changes
    - Add funding_rounds column to competitors table
    - Add total_funding column to competitors table
    - Set default values for both columns
*/

-- Add funding_rounds column if it doesn't exist
DO $$ 
BEGIN 
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'competitors' AND column_name = 'funding_rounds'
  ) THEN
    ALTER TABLE competitors 
    ADD COLUMN funding_rounds jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;

-- Add total_funding column if it doesn't exist
DO $$ 
BEGIN 
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'competitors' AND column_name = 'total_funding'
  ) THEN
    ALTER TABLE competitors 
    ADD COLUMN total_funding numeric DEFAULT 0;
  END IF;
END $$;