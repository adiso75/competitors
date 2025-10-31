/*
  # Create new competitors table without restrictions
  
  1. Changes
    - Drop existing competitors table
    - Create new table without RLS
    - Add all necessary columns with proper types
    - Add updated_at trigger
*/

-- Drop existing table if it exists
DROP TABLE IF EXISTS competitors;

-- Create new table
CREATE TABLE competitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  website text NOT NULL,
  industry text NOT NULL,
  founded text,
  description text,
  employees text,
  revenue text,
  headquarters text,
  last_updated timestamptz DEFAULT now(),
  linkedin_metrics jsonb DEFAULT '{"followers": 0, "followersGrowth": 0, "pageViews": 0, "lastUpdated": null}'::jsonb,
  products jsonb DEFAULT '[]'::jsonb,
  customers jsonb DEFAULT '[]'::jsonb,
  partners jsonb DEFAULT '[]'::jsonb,
  funding_rounds jsonb DEFAULT '[]'::jsonb,
  total_funding numeric DEFAULT 0,
  events jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger
CREATE TRIGGER update_competitors_updated_at
  BEFORE UPDATE
  ON competitors
  FOR EACH ROW
  EXECUTE PROCEDURE update_updated_at_column();