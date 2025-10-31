-- Add new columns for competitor details
ALTER TABLE competitors
ADD COLUMN IF NOT EXISTS focused_industries jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS other_industries jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS pets jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS strength text,
ADD COLUMN IF NOT EXISTS weaknesses text,
ADD COLUMN IF NOT EXISTS duality_angle text;