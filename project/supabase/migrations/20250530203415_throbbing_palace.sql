-- Add manual flag to funding rounds
ALTER TABLE competitors
ADD COLUMN IF NOT EXISTS manual_funding_rounds jsonb DEFAULT '[]'::jsonb;

-- Create a function to merge funding data
CREATE OR REPLACE FUNCTION merge_funding_data(
  auto_rounds jsonb,
  manual_rounds jsonb
) RETURNS jsonb AS $$
BEGIN
  -- Return manual rounds if they exist, otherwise return auto rounds
  IF manual_rounds IS NOT NULL AND manual_rounds != '[]'::jsonb THEN
    RETURN manual_rounds;
  ELSE
    RETURN auto_rounds;
  END IF;
END;
$$ LANGUAGE plpgsql;