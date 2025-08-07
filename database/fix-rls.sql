-- Fix Row Level Security for Pokemon table
-- Run this in Supabase SQL Editor

-- Allow inserts for authenticated users (or everyone for now)
CREATE POLICY "Allow Pokemon inserts" ON pokemon
  FOR INSERT USING (true);

-- Or alternatively, temporarily disable RLS for the migration:
-- ALTER TABLE pokemon DISABLE ROW LEVEL SECURITY;
