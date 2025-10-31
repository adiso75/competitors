/*
  # Create news table
  
  1. New Tables
    - `news`
      - `id` (uuid, primary key)
      - `company_name` (text, not null)
      - `title` (text, not null)
      - `description` (text)
      - `url` (text, not null)
      - `date` (timestamptz, not null)
      - `source` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Indexes
    - company_name (for efficient filtering)
    - date (for sorting and filtering)
*/

-- Create news table
CREATE TABLE news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  title text NOT NULL,
  description text,
  url text NOT NULL,
  date timestamptz NOT NULL,
  source text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX news_company_name_idx ON news (company_name);
CREATE INDEX news_date_idx ON news (date);

-- Create updated_at trigger
CREATE TRIGGER update_news_updated_at
  BEFORE UPDATE ON news
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();