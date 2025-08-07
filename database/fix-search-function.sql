-- Fix search function issue
-- First, drop the function if it exists to recreate it properly

DROP FUNCTION IF EXISTS search_pokemon(text, integer);

-- Create the search function with proper syntax
CREATE OR REPLACE FUNCTION search_pokemon(search_term text, limit_count integer DEFAULT 10)
RETURNS TABLE (
  pokedex_number integer,
  name text,
  display_name text,
  types text[],
  generation integer,
  region text,
  height decimal,
  weight decimal,
  base_stats jsonb,
  abilities text[],
  is_legendary boolean,
  is_mythical boolean,
  sprite_url text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.pokedex_number,
    p.name,
    p.display_name,
    p.types,
    p.generation,
    p.region,
    p.height,
    p.weight,
    p.base_stats,
    p.abilities,
    p.is_legendary,
    p.is_mythical,
    p.sprite_url
  FROM pokemon p
  WHERE 
    p.name ILIKE '%' || search_term || '%'
    OR COALESCE(p.display_name, '') ILIKE '%' || search_term || '%'
  ORDER BY 
    CASE WHEN p.name ILIKE search_term || '%' THEN 1
         WHEN p.name ILIKE '%' || search_term || '%' THEN 2
         WHEN COALESCE(p.display_name, '') ILIKE search_term || '%' THEN 3
         ELSE 4
    END,
    p.name
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permission to the anon role
GRANT EXECUTE ON FUNCTION search_pokemon TO anon;
GRANT EXECUTE ON FUNCTION search_pokemon TO authenticated;

-- Test the function
SELECT COUNT(*) as total_pokemon FROM pokemon;
SELECT * FROM search_pokemon('pikachu', 5);
