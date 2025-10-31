/*
  # Add external sources to competitors table

  1. Changes
    - Add external_sources column to competitors table to store external documentation links
    - Add duality_notes column to store competitor analysis notes
*/

ALTER TABLE competitors 
ADD COLUMN IF NOT EXISTS external_sources jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS duality_notes text;