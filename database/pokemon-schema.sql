-- Pokemon Database Schema for Supabase
-- This creates a comprehensive Pokemon database with all necessary fields

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Pokemon table with all necessary fields for the game
CREATE TABLE pokemon (
  id SERIAL PRIMARY KEY,
  pokedex_number INTEGER NOT NULL,
  name VARCHAR(100) NOT NULL,
  display_name VARCHAR(100), -- For alternate forms like "Samurott-Hisui"
  types TEXT[] NOT NULL, -- Array of types ["fire", "flying"]
  generation INTEGER NOT NULL,
  region VARCHAR(50),
  is_legendary BOOLEAN DEFAULT FALSE,
  is_mythical BOOLEAN DEFAULT FALSE,
  evolves_from VARCHAR(100),
  evolution_stage VARCHAR(20), -- "basic", "first", "second", "final"
  sprite_url TEXT,
  height DECIMAL,
  weight DECIMAL,
  base_stats JSONB, -- Store HP, Attack, Defense, etc.
  abilities TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for fast searching
CREATE INDEX idx_pokemon_name ON pokemon (name);
CREATE INDEX idx_pokemon_types ON pokemon USING GIN (types);
CREATE INDEX idx_pokemon_generation ON pokemon (generation);
CREATE INDEX idx_pokemon_region ON pokemon (region);
CREATE INDEX idx_pokemon_legendary ON pokemon (is_legendary);
CREATE INDEX idx_pokemon_mythical ON pokemon (is_mythical);
CREATE INDEX idx_pokemon_evolution_stage ON pokemon (evolution_stage);

-- Full-text search index
CREATE INDEX idx_pokemon_search ON pokemon USING GIN (
  to_tsvector('english', name || ' ' || COALESCE(display_name, ''))
);

-- Type combinations view for quick puzzle generation
CREATE MATERIALIZED VIEW pokemon_type_combinations AS
SELECT DISTINCT
  t1.type as type1,
  t2.type as type2,
  COUNT(*) as pokemon_count
FROM (
  SELECT unnest(types) as type FROM pokemon
) t1
CROSS JOIN (
  SELECT unnest(types) as type FROM pokemon
) t2
WHERE t1.type <= t2.type  -- Avoid duplicates like fire-water vs water-fire
GROUP BY t1.type, t2.type
HAVING COUNT(*) > 0;

-- Refresh the materialized view function
CREATE OR REPLACE FUNCTION refresh_type_combinations()
RETURNS TRIGGER AS $$
BEGIN
  REFRESH MATERIALIZED VIEW pokemon_type_combinations;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger to refresh when pokemon data changes
CREATE TRIGGER refresh_combinations_trigger
AFTER INSERT OR UPDATE OR DELETE ON pokemon
FOR EACH STATEMENT
EXECUTE FUNCTION refresh_type_combinations();

-- Function for fuzzy Pokemon search
CREATE OR REPLACE FUNCTION search_pokemon(
  search_term TEXT,
  limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
  id INTEGER,
  name VARCHAR,
  display_name VARCHAR,
  types TEXT[],
  generation INTEGER,
  region VARCHAR,
  is_legendary BOOLEAN,
  is_mythical BOOLEAN,
  sprite_url TEXT,
  similarity REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.name,
    p.display_name,
    p.types,
    p.generation,
    p.region,
    p.is_legendary,
    p.is_mythical,
    p.sprite_url,
    GREATEST(
      similarity(p.name, search_term),
      similarity(COALESCE(p.display_name, ''), search_term)
    ) as sim
  FROM pokemon p
  WHERE 
    p.name ILIKE '%' || search_term || '%'
    OR p.display_name ILIKE '%' || search_term || '%'
    OR similarity(p.name, search_term) > 0.3
    OR similarity(COALESCE(p.display_name, ''), search_term) > 0.3
  ORDER BY sim DESC, p.name
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security (optional, for future multi-user features)
ALTER TABLE pokemon ENABLE ROW LEVEL SECURITY;

-- Allow read access to everyone (Pokemon data is public)
CREATE POLICY "Pokemon are viewable by everyone" ON pokemon
  FOR SELECT USING (true);

-- Comments for documentation
COMMENT ON TABLE pokemon IS 'Complete Pokemon database with all necessary fields for Pokedoku game';
COMMENT ON COLUMN pokemon.types IS 'Array of Pokemon types, e.g., ["fire", "flying"]';
COMMENT ON COLUMN pokemon.base_stats IS 'JSON object with HP, Attack, Defense, etc.';
COMMENT ON FUNCTION search_pokemon IS 'Fuzzy search function for Pokemon names with similarity scoring';
