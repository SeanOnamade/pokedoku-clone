-- Enhanced search function that handles base names better
DROP FUNCTION IF EXISTS search_pokemon(text, integer);

CREATE OR REPLACE FUNCTION search_pokemon(search_term text, limit_count integer DEFAULT 10)
RETURNS TABLE (
  pokedex_number integer,
  name varchar(100),
  display_name varchar(100),
  types text[],
  generation integer,
  region varchar(50),
  height decimal,
  weight decimal,
  base_stats jsonb,
  abilities text[],
  is_legendary boolean,
  is_mythical boolean,
  sprite_url text
) AS $$
DECLARE
  base_name text;
BEGIN
  -- Extract base name (remove common suffixes like -galar, -alola, etc.)
  base_name := REGEXP_REPLACE(search_term, '-(galar|galarian|alola|alolan|hisui|hisuian)$', '', 'i');
  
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
    -- Exact matches first
    LOWER(p.name) = LOWER(search_term)
    OR LOWER(COALESCE(p.display_name, '')) = LOWER(search_term)
    -- Then prefix matches
    OR LOWER(p.name) LIKE LOWER(search_term) || '%'
    OR LOWER(COALESCE(p.display_name, '')) LIKE LOWER(search_term) || '%'
    -- Then substring matches
    OR LOWER(p.name) LIKE '%' || LOWER(search_term) || '%'
    OR LOWER(COALESCE(p.display_name, '')) LIKE '%' || LOWER(search_term) || '%'
    -- Also search for base name if different from search term
    OR (base_name != search_term AND (
      LOWER(p.name) LIKE LOWER(base_name) || '%'
      OR LOWER(COALESCE(p.display_name, '')) LIKE LOWER(base_name) || '%'
    ))
  ORDER BY 
    CASE 
      WHEN LOWER(p.name) = LOWER(search_term) THEN 1
      WHEN LOWER(COALESCE(p.display_name, '')) = LOWER(search_term) THEN 2
      WHEN LOWER(p.name) LIKE LOWER(search_term) || '%' THEN 3
      WHEN LOWER(COALESCE(p.display_name, '')) LIKE LOWER(search_term) || '%' THEN 4
      WHEN LOWER(p.name) = LOWER(base_name) THEN 5
      WHEN LOWER(p.name) LIKE LOWER(base_name) || '%' THEN 6
      WHEN LOWER(p.name) LIKE '%' || LOWER(search_term) || '%' THEN 7
      ELSE 8
    END,
    p.name
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION search_pokemon TO anon;
GRANT EXECUTE ON FUNCTION search_pokemon TO authenticated;

-- Test the enhanced function
SELECT name, display_name FROM search_pokemon('zapdos-galar', 5);
SELECT name, display_name FROM search_pokemon('zapdos', 5);
SELECT name, display_name FROM search_pokemon('samurott-hisui', 5);
