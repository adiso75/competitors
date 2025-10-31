/*
  # Create news table

  1. New Tables
    - `news`
      - `id` (uuid, primary key)
      - `company_name` (text, not null) - Name of the company the news is about
      - `title` (text, not null) - News article title
      - `description` (text, nullable) - News article description/summary
      - `url` (text, unique, not null) - URL to the full article
      - `date` (timestamptz, not null) - Publication date of the news
      - `source` (text, nullable) - News source name
      - `news_date_str` (text, nullable) - Human-readable date string
      - `deleted` (boolean, default false) - Soft delete flag
      - `created_at` (timestamptz, default now()) - Record creation timestamp
      - `updated_at` (timestamptz, default now()) - Record update timestamp

  2. Security
    - Enable RLS on `news` table
    - Add policy for public read access (since this appears to be public news data)
    - Add policy for service role write access

  3. Indexes
    - Index on company_name for filtering by company
    - Index on date for sorting by publication date
    - Unique constraint on url to prevent duplicates

  4. Triggers
    - Auto-update updated_at timestamp on record changes
*/

-- Create the news table
CREATE TABLE IF NOT EXISTS public.news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL,
  title text NOT NULL,
  description text,
  url text UNIQUE NOT NULL,
  date timestamptz NOT NULL,
  source text,
  news_date_str text,
  deleted boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS news_company_name_idx ON public.news (company_name);
CREATE INDEX IF NOT EXISTS news_date_idx ON public.news (date);
CREATE INDEX IF NOT EXISTS news_deleted_idx ON public.news (deleted);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_news_updated_at'
  ) THEN
    CREATE TRIGGER update_news_updated_at
      BEFORE UPDATE ON public.news
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Enable Row Level Security
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access (news is typically public information)
CREATE POLICY "Allow public read access to news"
  ON public.news
  FOR SELECT
  TO public
  USING (deleted = false);

-- Create policy for authenticated users to read all news (including deleted)
CREATE POLICY "Allow authenticated users full read access"
  ON public.news
  FOR SELECT
  TO authenticated
  USING (true);

-- Create policy for service role to have full access
CREATE POLICY "Allow service role full access"
  ON public.news
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create policy for authenticated users to insert news
CREATE POLICY "Allow authenticated users to insert news"
  ON public.news
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create policy for authenticated users to update news
CREATE POLICY "Allow authenticated users to update news"
  ON public.news
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);