/*
  # Create competitors table

  1. New Tables
    - `competitors`
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `website` (text, not null)
      - `industry` (text, not null)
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
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Indexes
    - Name
    - Website
    - Industry

  3. Triggers
    - Auto-update updated_at timestamp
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

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS update_competitors_updated_at ON competitors;
CREATE TRIGGER update_competitors_updated_at
  BEFORE UPDATE ON competitors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add indexes for commonly queried columns
CREATE INDEX IF NOT EXISTS competitors_name_idx ON competitors (name);
CREATE INDEX IF NOT EXISTS competitors_website_idx ON competitors (website);
CREATE INDEX IF NOT EXISTS competitors_industry_idx ON competitors (industry);