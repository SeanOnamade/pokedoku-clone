-- Fix the corrupted materialized view
-- Run this in Supabase SQL Editor

-- First, drop the corrupted view and function
DROP MATERIALIZED VIEW IF EXISTS pokemon_type_combinations CASCADE;
DROP FUNCTION IF EXISTS refresh_type_combinations() CASCADE;

-- Create a CORRECTED type combinations view (no cross join madness!)
CREATE MATERIALIZED VIEW pokemon_type_combinations AS
SELECT 
  CASE 
    WHEN array_length(types, 1) = 1 THEN types[1]
    ELSE types[1]
  END as type1,
  CASE 
    WHEN array_length(types, 1) = 2 THEN types[2]
    ELSE types[1]  -- For single-type Pokemon, use same type
  END as type2,
  COUNT(*) as pokemon_count
FROM pokemon
WHERE types IS NOT NULL 
  AND array_length(types, 1) >= 1
GROUP BY 
  CASE 
    WHEN array_length(types, 1) = 1 THEN types[1]
    ELSE types[1]
  END,
  CASE 
    WHEN array_length(types, 1) = 2 THEN types[2]
    ELSE types[1]
  END
HAVING COUNT(*) > 0;

-- Create index for performance
CREATE INDEX ON pokemon_type_combinations (type1, type2);

-- Create refresh function
CREATE OR REPLACE FUNCTION refresh_type_combinations()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW pokemon_type_combinations;
END;
$$ LANGUAGE plpgsql;

-- Test the fixed view
SELECT * FROM pokemon_type_combinations 
WHERE pokemon_count < 100  -- Should show reasonable numbers now
ORDER BY pokemon_count DESC 
LIMIT 10;
