-- Add soft delete column to news table
ALTER TABLE news
ADD COLUMN IF NOT EXISTS deleted boolean DEFAULT false;

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS news_deleted_idx ON news (deleted);

-- Update existing news to have deleted = false
UPDATE news SET deleted = false WHERE deleted IS NULL;