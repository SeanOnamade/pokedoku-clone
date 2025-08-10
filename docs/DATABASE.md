# 🗄️ Database Schema Documentation

Complete documentation of the Supabase database schema for Pokédoku.

## 📋 Table Overview

| Table | Purpose | Records | Key Features |
|-------|---------|---------|--------------|
| `pokemon` | Complete Pokemon database | 1,150+ | All forms, accurate data |
| `daily_puzzles` | Auto-generated daily challenges | 365+/year | GitHub Actions automation |
| `user_daily_attempts` | User progress on daily puzzles | Per user/day | Auto-save functionality |
| `user_puzzle_completions` | Gallery completion history | Unlimited | Performance tracking |
| `user_settings` | Cross-device settings sync | 1 per user | localStorage fallback |

## 🐾 Pokemon Table

The core Pokemon database with comprehensive data for puzzle generation.

```sql
CREATE TABLE pokemon (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  sprite_url TEXT,
  
  -- Type Information
  type1 VARCHAR(50) NOT NULL,
  type2 VARCHAR(50),
  
  -- Regional Data
  generation INTEGER NOT NULL,
  region VARCHAR(50) NOT NULL,
  
  -- Evolution Data
  evolution_stage VARCHAR(50) NOT NULL,
  
  -- Special Categories (Boolean flags)
  is_starter BOOLEAN DEFAULT FALSE,
  is_legendary BOOLEAN DEFAULT FALSE,
  is_mythical BOOLEAN DEFAULT FALSE,
  is_fossil BOOLEAN DEFAULT FALSE,
  is_ultra_beast BOOLEAN DEFAULT FALSE,
  is_pseudo_legendary BOOLEAN DEFAULT FALSE,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_pokemon_type1 ON pokemon(type1);
CREATE INDEX idx_pokemon_type2 ON pokemon(type2);
CREATE INDEX idx_pokemon_generation ON pokemon(generation);
CREATE INDEX idx_pokemon_region ON pokemon(region);
CREATE INDEX idx_pokemon_evolution_stage ON pokemon(evolution_stage);
CREATE INDEX idx_pokemon_is_starter ON pokemon(is_starter);
CREATE INDEX idx_pokemon_is_legendary ON pokemon(is_legendary);
CREATE INDEX idx_pokemon_is_mythical ON pokemon(is_mythical);
```

### Sample Data
```sql
-- Example Pokemon entries
INSERT INTO pokemon VALUES
(1, 'Bulbasaur', 'https://...', 'Grass', 'Poison', 1, 'Kanto', 'First', true, false, false, false, false, false),
(25, 'Pikachu', 'https://...', 'Electric', NULL, 1, 'Kanto', 'Basic', false, false, false, false, false, false),
(150, 'Mewtwo', 'https://...', 'Psychic', NULL, 1, 'Kanto', 'Basic', false, true, false, false, false, false);
```

### Data Integrity Rules
- **Evolution Stages**: `Basic`, `First`, `Second`, `Final`
- **Regions**: `Kanto`, `Johto`, `Hoenn`, `Sinnoh`, `Unova`, `Kalos`, `Alola`, `Galar`, `Hisui`, `Paldea`
- **Types**: All 18 official Pokemon types
- **Generations**: 1-9 (with regional forms showing introduction gen)

## 📅 Daily Puzzles Table

Auto-generated daily challenges with archival system.

```sql
CREATE TABLE daily_puzzles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  grid_size VARCHAR(10) NOT NULL, -- '2x2', '3x3', '4x4'
  
  -- Puzzle Configuration
  constraints_data JSONB NOT NULL,
  difficulty VARCHAR(20) NOT NULL, -- 'easy', 'medium', 'hard'
  difficulty_score DECIMAL(3,2), -- 0.00 to 1.00
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Ensure one puzzle per day per size
  UNIQUE(date, grid_size)
);

-- Indexes
CREATE INDEX idx_daily_puzzles_date ON daily_puzzles(date);
CREATE INDEX idx_daily_puzzles_grid_size ON daily_puzzles(grid_size);
```

### Constraints Data Structure
```json
{
  "rowConstraints": [
    {"type": "type", "value": "Fire"},
    {"type": "region", "value": "Kanto"},
    {"type": "generation", "value": "Gen 1"}
  ],
  "colConstraints": [
    {"type": "evolution", "value": "Basic"},
    {"type": "special", "value": "Starter"},
    {"type": "type", "value": "Water"}
  ]
}
```

## 👤 User Daily Attempts Table

Tracks user progress on daily puzzles with auto-save functionality.

```sql
CREATE TABLE user_daily_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_puzzle_id UUID NOT NULL REFERENCES daily_puzzles(id) ON DELETE CASCADE,
  
  -- Progress Data
  grid_state JSONB NOT NULL, -- Current grid state
  hints_used INTEGER DEFAULT 0,
  wrong_guesses INTEGER DEFAULT 0,
  start_time TIMESTAMPTZ DEFAULT NOW(),
  
  -- Completion Data
  is_completed BOOLEAN DEFAULT FALSE,
  completion_time INTEGER, -- milliseconds
  final_score INTEGER,
  grade VARCHAR(5), -- 'S+', 'S', 'A+', etc.
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- One attempt per user per puzzle
  UNIQUE(user_id, daily_puzzle_id)
);

-- Indexes
CREATE INDEX idx_user_daily_attempts_user_id ON user_daily_attempts(user_id);
CREATE INDEX idx_user_daily_attempts_daily_puzzle_id ON user_daily_attempts(daily_puzzle_id);
CREATE INDEX idx_user_daily_attempts_is_completed ON user_daily_attempts(is_completed);
```

### Grid State Structure
```json
{
  "grid": [
    [
      {"pokemon": {"id": 25, "name": "Pikachu"}, "isCorrect": true},
      {"pokemon": null, "isCorrect": false}
    ],
    [
      {"pokemon": {"id": 6, "name": "Charizard"}, "isCorrect": true}, 
      {"pokemon": null, "isCorrect": false}
    ]
  ],
  "selectedCell": [0, 1]
}
```

## 🏆 User Puzzle Completions Table

Gallery system for tracking all completed puzzles (daily and random).

```sql
CREATE TABLE user_puzzle_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Puzzle Information
  puzzle_type VARCHAR(20) NOT NULL, -- 'daily' or 'random'
  daily_puzzle_id UUID REFERENCES daily_puzzles(id), -- NULL for random
  grid_size VARCHAR(10) NOT NULL,
  
  -- Completion Data
  completed_grid JSONB NOT NULL,
  row_constraints JSONB NOT NULL,
  column_constraints JSONB NOT NULL,
  
  -- Performance Metrics
  completion_time INTEGER NOT NULL, -- milliseconds
  score INTEGER NOT NULL,
  grade VARCHAR(5) NOT NULL,
  hints_used INTEGER DEFAULT 0,
  wrong_guesses INTEGER DEFAULT 0,
  difficulty_score DECIMAL(3,2),
  
  -- Scoring Breakdown
  scoring_factors JSONB,
  
  -- Calculated fields (for display)
  formatted_completion_time TEXT GENERATED ALWAYS AS (
    CASE 
      WHEN completion_time >= 3600000 THEN 
        FLOOR(completion_time / 3600000) || 'h ' || 
        FLOOR((completion_time % 3600000) / 60000) || 'm'
      WHEN completion_time >= 60000 THEN 
        FLOOR(completion_time / 60000) || ':' || 
        LPAD(FLOOR((completion_time % 60000) / 1000)::TEXT, 2, '0')
      ELSE 
        FLOOR(completion_time / 1000) || 's'
    END
  ) STORED,
  
  performance_percentage INTEGER GENERATED ALWAYS AS (
    CASE 
      WHEN scoring_factors->>'maxPossibleScore' IS NOT NULL AND 
           (scoring_factors->>'maxPossibleScore')::INTEGER > 0 THEN
        ROUND((score::DECIMAL / (scoring_factors->>'maxPossibleScore')::INTEGER) * 100)
      ELSE 100
    END
  ) STORED,
  
  relative_date TEXT GENERATED ALWAYS AS (
    CASE 
      WHEN completed_at::DATE = CURRENT_DATE THEN 'Today'
      WHEN completed_at::DATE = CURRENT_DATE - INTERVAL '1 day' THEN 'Yesterday'
      WHEN completed_at::DATE > CURRENT_DATE - INTERVAL '7 days' THEN 
        TO_CHAR(completed_at, 'Day')
      ELSE TO_CHAR(completed_at, 'Mon DD')
    END
  ) STORED,
  
  -- Metadata
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for gallery queries
CREATE INDEX idx_user_completions_user_id ON user_puzzle_completions(user_id);
CREATE INDEX idx_user_completions_type ON user_puzzle_completions(puzzle_type);
CREATE INDEX idx_user_completions_grid_size ON user_puzzle_completions(grid_size);
CREATE INDEX idx_user_completions_grade ON user_puzzle_completions(grade);
CREATE INDEX idx_user_completions_completed_at ON user_puzzle_completions(completed_at DESC);
CREATE INDEX idx_user_completions_user_date ON user_puzzle_completions(user_id, completed_at DESC);
```

### Scoring Factors Structure
```json
{
  "baseScore": 1000,
  "timeBonus": 200,
  "accuracyBonus": 150,
  "maxPossibleScore": 2600,
  "factors": {
    "time": {"score": 200, "description": "Fast completion"},
    "accuracy": {"score": 150, "description": "Few mistakes"},
    "difficulty": {"multiplier": 1.3, "description": "Medium difficulty"}
  }
}
```

## ⚙️ User Settings Table

Cross-device settings synchronization with localStorage fallback.

```sql
CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  
  -- Settings JSON
  settings JSONB NOT NULL DEFAULT '{}',
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_user_settings_user_id ON user_settings(user_id);
```

### Settings Structure
```json
{
  "theme": "auto", // "dark", "light", "auto"
  "defaultDifficulty": "medium", // "easy", "medium", "hard"
  "defaultGridSize": "3x3", // "2x2", "3x3", "4x4"
  "hintsDisabled": false,
  "hardGuessingMode": false
}
```

## 🔐 Row Level Security (RLS)

All tables implement RLS for data security:

### Pokemon Table
```sql
-- Public read access (no authentication required)
CREATE POLICY "Pokemon data is publicly readable" ON pokemon
  FOR SELECT USING (true);
```

### Daily Puzzles Table
```sql
-- Public read access for daily puzzles
CREATE POLICY "Daily puzzles are publicly readable" ON daily_puzzles
  FOR SELECT USING (true);
```

### User Tables (Attempts, Completions, Settings)
```sql
-- Users can only access their own data
CREATE POLICY "Users can view their own attempts" ON user_daily_attempts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own attempts" ON user_daily_attempts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own attempts" ON user_daily_attempts
  FOR UPDATE USING (auth.uid() = user_id);

-- Similar policies for completions and settings tables
```

## 📊 Performance Optimizations

### Computed Columns
- `formatted_completion_time`: Human-readable time format
- `performance_percentage`: Score percentage calculation
- `relative_date`: User-friendly date display

### Indexing Strategy
- Composite indexes for common query patterns
- Covering indexes for gallery pagination
- Partial indexes for filtered queries

### Query Patterns
```sql
-- Gallery query with pagination
SELECT *, COUNT(*) OVER() as total_count
FROM user_puzzle_completions 
WHERE user_id = $1 
ORDER BY completed_at DESC 
LIMIT $2 OFFSET $3;

-- Daily puzzle with user attempt
SELECT dp.*, uda.grid_state, uda.is_completed
FROM daily_puzzles dp
LEFT JOIN user_daily_attempts uda ON dp.id = uda.daily_puzzle_id 
  AND uda.user_id = $1
WHERE dp.date = $2 AND dp.grid_size = $3;
```

## 🚀 Data Migration & Maintenance

### Automated Tasks
- **Daily Puzzle Generation**: GitHub Actions workflow at 00:05 UTC
- **Data Cleanup**: Periodic cleanup of old attempts (optional)
- **Analytics**: Aggregate completion statistics (future)

### Backup Strategy
- Supabase automatic backups (Point-in-time recovery)
- Critical data (Pokemon, Settings) backed up regularly
- Export functionality for user data

### Monitoring
- Query performance monitoring via Supabase dashboard
- Database size and growth tracking
- User activity metrics

