/*
  # Create news table

  1. New Tables
    - `news`
      - `id` (uuid, primary key)
      - `company_name` (text)
      - `title` (text)
      - `description` (text)
      - `url` (text)
      - `date` (timestamptz)
      - `source` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
  
  2. Indexes
    - Index on company_name for faster lookups
    - Index on date for chronological queries
*/

-- Create news table
CREATE TABLE IF NOT EXISTS news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  title text NOT NULL,
  description text,
  url text NOT NULL UNIQUE,
  date timestamptz NOT NULL,
  source text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS news_company_name_idx ON news (company_name);
CREATE INDEX IF NOT EXISTS news_date_idx ON news (date DESC);

-- Create updated_at trigger
CREATE TRIGGER update_news_updated_at
  BEFORE UPDATE ON news
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();