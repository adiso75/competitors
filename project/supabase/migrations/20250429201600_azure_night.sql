/*
  # Create competitors schema

  1. New Tables
    - `competitors`
      - `id` (uuid, primary key)
      - `name` (text, required)
      - `website` (text, required)
      - `industry` (text, required)
      - `founded` (text)
      - `description` (text)
      - `employees` (text)
      - `revenue` (text)
      - `headquarters` (text)
      - `last_updated` (timestamptz)
      - `linkedin_metrics` (jsonb)
      - `products` (jsonb)
      - `customers` (jsonb)
      - `partners` (jsonb)
      - `funding_rounds` (jsonb)
      - `total_funding` (numeric)
      - `events` (jsonb)

  2. Security
    - Enable RLS on `competitors` table
    - Add policies for authenticated users to read all competitors
    - Add policies for authenticated users to insert/update/delete competitors
*/

CREATE TABLE IF NOT EXISTS competitors (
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

-- Enable RLS
ALTER TABLE competitors ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Enable read access for all authenticated users"
  ON competitors
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Enable insert for authenticated users"
  ON competitors
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users"
  ON competitors
  FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Enable delete for authenticated users"
  ON competitors
  FOR DELETE
  TO authenticated
  USING (true);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_competitors_updated_at
  BEFORE UPDATE
  ON competitors
  FOR EACH ROW
  EXECUTE PROCEDURE update_updated_at_column();