-- Initial Achievement Definitions
-- This populates the achievements table with our starting set

INSERT INTO achievements (id, name, description, category, emoji, rarity, requirements, total_required, sort_order) VALUES

-- Collection-Based Achievements (5)
('legendary_birds', 'Legendary Birds', 'Use Articuno, Zapdos, and Moltres in completed puzzles', 'collection', '🐦', 'rare', '{"pokemon_ids": [144, 145, 146]}', 3, 10),
('legendary_beasts', 'Legendary Beasts', 'Use Raikou, Entei, and Suicune in completed puzzles', 'collection', '⚡', 'rare', '{"pokemon_ids": [243, 244, 245]}', 3, 11),
('weather_masters', 'Weather Masters', 'Use Kyogre, Groudon, and Rayquaza in completed puzzles', 'collection', '🌪️', 'epic', '{"pokemon_ids": [382, 383, 384]}', 3, 12),
('creation_trio', 'Creation Trio', 'Use Dialga, Palkia, and Giratina in completed puzzles', 'collection', '⭐', 'epic', '{"pokemon_ids": [483, 484, 487]}', 3, 13),
('starter_squad', 'Starter Squad', 'Use all 3 starter Pokemon from any single generation', 'collection', '🌱', 'common', '{"type": "generation_starters", "generations": [1,2,3,4,5,6,7,8,9]}', 3, 14),

-- Type-Based Achievements (4)
('type_master', 'Type Master', 'Use Pokemon of all 18 different types in completed puzzles', 'type', '🎯', 'legendary', '{"types": ["normal","fire","water","grass","electric","psychic","ice","dragon","dark","fighting","poison","ground","flying","rock","bug","ghost","steel","fairy"]}', 18, 20),
('fire_expert', 'Fire Type Expert', 'Use 10 different Fire-type Pokemon in completed puzzles', 'type', '🔥', 'common', '{"type": "fire", "unique_pokemon": true}', 10, 21),
('water_expert', 'Water Type Expert', 'Use 10 different Water-type Pokemon in completed puzzles', 'type', '💧', 'common', '{"type": "water", "unique_pokemon": true}', 10, 22),
('grass_expert', 'Grass Type Expert', 'Use 10 different Grass-type Pokemon in completed puzzles', 'type', '🌿', 'common', '{"type": "grass", "unique_pokemon": true}', 10, 23),

-- Generation-Based Achievements (3)
('gotta_catch_all_gens', 'Gotta Catch All Gens', 'Use Pokemon from every generation in completed puzzles', 'generation', '🌍', 'rare', '{"generations": [1,2,3,4,5,6,7,8,9]}', 9, 30),
('gen1_purist', 'Gen 1 Purist', 'Complete 10 puzzles using only Generation 1 Pokemon', 'generation', '🎮', 'common', '{"generation": 1, "puzzle_count": true}', 10, 31),
('cross_gen_master', 'Cross-Gen Master', 'Use Pokemon from 4+ different generations in a single day', 'generation', '🔄', 'rare', '{"type": "daily_diversity", "min_generations": 4}', 4, 32),

-- Special Category Achievements (3)
('fossil_hunter', 'Fossil Hunter', 'Use 5 different fossil Pokemon in completed puzzles', 'special', '🦴', 'common', '{"category": "fossil", "unique_pokemon": true}', 5, 40),
('baby_steps', 'Baby Steps', 'Use 5 different baby Pokemon in completed puzzles', 'special', '👶', 'common', '{"category": "baby", "unique_pokemon": true}', 5, 41),
('legendary_collector', 'Legendary Collector', 'Use 10 different legendary Pokemon in completed puzzles', 'special', '👑', 'epic', '{"category": "legendary", "unique_pokemon": true}', 10, 42);

-- Update the modified timestamp
UPDATE achievements SET created_at = NOW();
