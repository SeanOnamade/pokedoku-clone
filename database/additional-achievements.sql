-- Additional Achievement Definitions (15 new achievements)
-- Adding more variety and depth to the achievement system

INSERT INTO achievements (id, name, description, category, emoji, rarity, requirements, total_required, sort_order) VALUES

-- More Collection-Based Achievements (5)
('lake_guardians', 'Lake Guardians', 'Use Uxie, Mesprit, and Azelf in completed puzzles', 'collection', '🌊', 'rare', '{"pokemon_ids": [480, 481, 482]}', 3, 15),
('eon_duo', 'Eon Duo', 'Use both Latios and Latias in completed puzzles', 'collection', '✈️', 'rare', '{"pokemon_ids": [380, 381]}', 2, 16),
('lunar_duo', 'Lunar Duo', 'Use both Cresselia and Darkrai in completed puzzles', 'collection', '🌙', 'epic', '{"pokemon_ids": [488, 491]}', 2, 17),
('legendary_titans', 'Legendary Titans', 'Use all Legendary Titan Pokemon (Regirock, Regice, Registeel)', 'collection', '⛰️', 'epic', '{"pokemon_ids": [377, 378, 379]}', 3, 18),
('eeveelution_master', 'Eeveelution Master', 'Use 5 different Eeveelutions in completed puzzles', 'collection', '🦊', 'rare', '{"pokemon_ids": [134, 135, 136, 196, 197, 470, 471, 700]}', 5, 19),

-- Performance-Based Achievements (4)
('speed_demon', 'Speed Demon', 'Complete a 3x3 puzzle in under 60 seconds', 'performance', '⚡', 'rare', '{"type": "completion_time", "grid_size": "3x3", "max_time": 60000}', 1, 50),
('perfectionist', 'Perfectionist', 'Get 5 S+ grades in completed puzzles', 'performance', '💎', 'epic', '{"type": "grade_count", "grade": "S+"}', 5, 51),
('hint_free', 'Hint Free', 'Complete 10 puzzles without using any hints', 'performance', '🧠', 'common', '{"type": "no_hints_count"}', 10, 52),
('streak_master', 'Streak Master', 'Complete puzzles on 7 consecutive days', 'performance', '🔥', 'rare', '{"type": "daily_streak"}', 7, 53),

-- More Type-Based Achievements (3)
('psychic_expert', 'Psychic Expert', 'Use 8 different Psychic-type Pokemon in completed puzzles', 'type', '🔮', 'common', '{"type": "psychic", "unique_pokemon": true}', 8, 24),
('dragon_tamer', 'Dragon Tamer', 'Use 6 different Dragon-type Pokemon in completed puzzles', 'type', '🐉', 'rare', '{"type": "dragon", "unique_pokemon": true}', 6, 25),
('steel_specialist', 'Steel Specialist', 'Use 7 different Steel-type Pokemon in completed puzzles', 'type', '⚙️', 'common', '{"type": "steel", "unique_pokemon": true}', 7, 26),

-- Milestone Achievements (2)
('century_club', 'Century Club', 'Complete 100 total puzzles', 'milestone', '💯', 'epic', '{"type": "puzzle_count_total"}', 100, 60),
('daily_dedication', 'Daily Dedication', 'Complete 30 daily puzzles', 'milestone', '📅', 'rare', '{"type": "daily_puzzle_count"}', 30, 61),

-- Special Category Achievement (1)
('mythical_encounter', 'Mythical Encounter', 'Use 5 different mythical Pokemon in completed puzzles', 'special', '✨', 'legendary', '{"category": "mythical", "unique_pokemon": true}', 5, 43);

-- Update the modified timestamp for new achievements
UPDATE achievements SET created_at = NOW() WHERE id IN (
  'lake_guardians', 'eon_duo', 'lunar_duo', 'legendary_titans', 'eeveelution_master',
  'speed_demon', 'perfectionist', 'hint_free', 'streak_master',
  'psychic_expert', 'dragon_tamer', 'steel_specialist',
  'century_club', 'daily_dedication', 'mythical_encounter'
);

