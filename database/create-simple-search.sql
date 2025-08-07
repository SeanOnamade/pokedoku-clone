-- Create a simple search function without similarity
-- This works without requiring additional PostgreSQL extensions

DROP FUNCTION IF EXISTS search_pokemon(text, integer);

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
    CASE 
      WHEN LOWER(p.name) = LOWER(search_term) THEN 1
      WHEN LOWER(p.name) LIKE LOWER(search_term) || '%' THEN 2
      WHEN LOWER(p.name) LIKE '%' || LOWER(search_term) || '%' THEN 3
      WHEN LOWER(COALESCE(p.display_name, '')) LIKE LOWER(search_term) || '%' THEN 4
      ELSE 5
    END,
    p.name
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION search_pokemon TO anon;
GRANT EXECUTE ON FUNCTION search_pokemon TO authenticated;

-- Test the function
SELECT * FROM search_pokemon('pikachu', 3);
SELECT * FROM search_pokemon('char', 5);
