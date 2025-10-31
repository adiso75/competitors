/*
  # Fix Competitors Table RLS Policies

  1. Changes
    - Drop existing RLS policies that aren't working correctly
    - Create new RLS policies with proper security rules
    
  2. Security
    - Enable RLS on competitors table (already enabled)
    - Add policies for all CRUD operations for authenticated users
    - Ensure proper security checks are in place
*/

-- Drop existing policies that aren't working
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON competitors;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON competitors;
DROP POLICY IF EXISTS "Enable read access for all authenticated users" ON competitors;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON competitors;

-- Create new policies with proper security rules
CREATE POLICY "Enable read access for authenticated users" ON competitors
  FOR SELECT 
  TO authenticated 
  USING (true);

CREATE POLICY "Enable insert for authenticated users" ON competitors
  FOR INSERT 
  TO authenticated 
  WITH CHECK (true);

CREATE POLICY "Enable update for authenticated users" ON competitors
  FOR UPDATE 
  TO authenticated 
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete for authenticated users" ON competitors
  FOR DELETE 
  TO authenticated 
  USING (true);