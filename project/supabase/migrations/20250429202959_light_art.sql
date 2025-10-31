-- Drop existing policies
DROP POLICY IF EXISTS "Enable delete for authenticated users" ON competitors;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON competitors;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON competitors;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON competitors;

-- Disable RLS
ALTER TABLE competitors DISABLE ROW LEVEL SECURITY;