-- Evolution Tree Schema for Pokemon
-- Adds evolution chain support to the existing pokemon table

-- Add evolution chain ID column to link Pokemon in the same evolution family
ALTER TABLE pokemon 
ADD COLUMN IF NOT EXISTS evolution_chain_id INTEGER;

-- Add evolution conditions as JSONB for complex evolution requirements
ALTER TABLE pokemon 
ADD COLUMN IF NOT EXISTS evolution_conditions JSONB;

-- Add evolution trigger type for quick filtering
ALTER TABLE pokemon 
ADD COLUMN IF NOT EXISTS evolution_trigger VARCHAR(50);

-- Add evolution item required (if any)
ALTER TABLE pokemon 
ADD COLUMN IF NOT EXISTS evolution_item VARCHAR(100);

-- Add minimum level for evolution (if applicable)
ALTER TABLE pokemon 
ADD COLUMN IF NOT EXISTS evolution_min_level INTEGER;

-- Create index on evolution_chain_id for fast lookups
CREATE INDEX IF NOT EXISTS idx_pokemon_evolution_chain 
ON pokemon(evolution_chain_id);

-- Create index on evolution_trigger for filtering
CREATE INDEX IF NOT EXISTS idx_pokemon_evolution_trigger 
ON pokemon(evolution_trigger);

-- Add comments for documentation
COMMENT ON COLUMN pokemon.evolution_chain_id IS 'ID linking Pokemon in the same evolution family (from PokeAPI)';
COMMENT ON COLUMN pokemon.evolution_conditions IS 'Full evolution requirements as JSON (trigger, item, level, conditions)';
COMMENT ON COLUMN pokemon.evolution_trigger IS 'Primary evolution trigger: level-up, use-item, trade, etc.';
COMMENT ON COLUMN pokemon.evolution_item IS 'Item required for evolution (e.g., thunder-stone, link-cable)';
COMMENT ON COLUMN pokemon.evolution_min_level IS 'Minimum level required for evolution (if applicable)';

-- Example evolution_conditions structure:
-- {
--   "trigger": "level-up",
--   "min_level": 16,
--   "time_of_day": null,
--   "location": null,
--   "item": null,
--   "known_move": null,
--   "known_move_type": null,
--   "minimum_happiness": null,
--   "minimum_beauty": null,
--   "minimum_affection": null,
--   "relative_physical_stats": null,
--   "party_species": null,
--   "party_type": null,
--   "trade_species": null,
--   "needs_overworld_rain": false,
--   "turn_upside_down": false,
--   "gender": null
-- }
