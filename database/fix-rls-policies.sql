-- Fix RLS policies to allow updates for Pokemon data
-- Run this in your Supabase SQL Editor

-- Allow updates for Pokemon table (since Pokemon data corrections are legitimate)
CREATE POLICY "Allow Pokemon updates" ON pokemon
  FOR UPDATE USING (true);

-- Allow inserts for Pokemon table (for adding new forms/variants)
CREATE POLICY "Allow Pokemon inserts" ON pokemon
  FOR INSERT WITH CHECK (true);

-- Verify current policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'pokemon';
