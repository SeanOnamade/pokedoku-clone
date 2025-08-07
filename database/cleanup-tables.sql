-- Clean up corrupted/unwanted tables
-- Run this in Supabase SQL Editor

-- Drop the problematic pokemon_type_combinations table
DROP TABLE IF EXISTS pokemon_type_combinations CASCADE;

-- Verify our main pokemon table is clean
SELECT 
  COUNT(*) as total_pokemon,
  COUNT(DISTINCT name) as unique_names,
  MIN(length(name)) as shortest_name,
  MAX(length(name)) as longest_name
FROM pokemon;

-- Check for any problematic records
SELECT name, length(name), pokedex_number 
FROM pokemon 
WHERE name IS NULL 
   OR name = '' 
   OR length(name) > 50 
   OR pokedex_number IS NULL
LIMIT 10;

-- Verify regional forms are present
SELECT COUNT(*) as regional_forms_count
FROM pokemon 
WHERE name LIKE '%-alola%' 
   OR name LIKE '%-galar%' 
   OR name LIKE '%-hisui%' 
   OR name LIKE '%-paldea%';
