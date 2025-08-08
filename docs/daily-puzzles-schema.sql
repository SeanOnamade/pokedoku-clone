-- Daily Puzzles System Database Schema
-- This creates the tables needed for automated daily puzzle generation

-- Table to store daily puzzles
CREATE TABLE daily_puzzles (
  id SERIAL PRIMARY KEY,
  date DATE UNIQUE NOT NULL,
  grid_size VARCHAR(3) NOT NULL CHECK (grid_size IN ('2x2', '3x3', '4x4')),
  constraints_data JSONB NOT NULL, -- Store row/column constraints
  solutions JSONB NOT NULL, -- Store valid Pokemon solutions 
  difficulty_score FLOAT NOT NULL,
  difficulty_breakdown JSONB NOT NULL, -- Store easy/medium/hard cell counts
  puzzle_data JSONB NOT NULL, -- Complete puzzle structure
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to track user progress on daily puzzles
CREATE TABLE daily_puzzle_attempts (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_puzzle_id INTEGER REFERENCES daily_puzzles(id) ON DELETE CASCADE,
  grid_state JSONB NOT NULL, -- Current state of user's grid
  is_completed BOOLEAN DEFAULT FALSE,
  completion_time INTEGER, -- Time in seconds, null if not completed
  score INTEGER, -- Score based on difficulty and time
  hints_used INTEGER DEFAULT 0,
  attempts_count INTEGER DEFAULT 1,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure one attempt per user per daily puzzle
  UNIQUE(user_id, daily_puzzle_id)
);

-- Table to store puzzle generation statistics and metadata
CREATE TABLE puzzle_generation_stats (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL,
  grid_size VARCHAR(3) NOT NULL,
  generation_attempts INTEGER NOT NULL,
  generation_time_ms INTEGER NOT NULL,
  fallback_used BOOLEAN DEFAULT FALSE,
  difficulty_target VARCHAR(10), -- 'easy', 'medium', 'hard'
  difficulty_achieved FLOAT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_daily_puzzles_date ON daily_puzzles(date);
CREATE INDEX idx_daily_puzzles_grid_size ON daily_puzzles(grid_size);
CREATE INDEX idx_daily_puzzle_attempts_user_date ON daily_puzzle_attempts(user_id, daily_puzzle_id);
CREATE INDEX idx_daily_puzzle_attempts_completed ON daily_puzzle_attempts(is_completed);
CREATE INDEX idx_puzzle_generation_stats_date ON puzzle_generation_stats(date);

-- Row Level Security (RLS) policies
ALTER TABLE daily_puzzles ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_puzzle_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE puzzle_generation_stats ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read daily puzzles (they're public)
CREATE POLICY "Daily puzzles are viewable by everyone" 
  ON daily_puzzles FOR SELECT 
  USING (true);

-- Allow service role to insert/update daily puzzles
CREATE POLICY "Service role can manage daily puzzles" 
  ON daily_puzzles FOR ALL 
  USING (auth.role() = 'service_role');

-- Users can only see and modify their own attempts
CREATE POLICY "Users can view own attempts" 
  ON daily_puzzle_attempts FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own attempts" 
  ON daily_puzzle_attempts FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own attempts" 
  ON daily_puzzle_attempts FOR UPDATE 
  USING (auth.uid() = user_id);

-- Only service role can read generation stats
CREATE POLICY "Service role can view generation stats" 
  ON puzzle_generation_stats FOR SELECT 
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can insert generation stats" 
  ON puzzle_generation_stats FOR INSERT 
  WITH CHECK (auth.role() = 'service_role');

-- Triggers to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_daily_puzzles_updated_at 
  BEFORE UPDATE ON daily_puzzles 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_daily_puzzle_attempts_updated_at 
  BEFORE UPDATE ON daily_puzzle_attempts 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to get today's puzzle for a specific grid size
CREATE OR REPLACE FUNCTION get_todays_puzzle(puzzle_grid_size TEXT)
RETURNS TABLE (
  id INTEGER,
  date DATE,
  grid_size VARCHAR(3),
  constraints_data JSONB,
  difficulty_score FLOAT,
  difficulty_breakdown JSONB,
  puzzle_data JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    dp.id,
    dp.date,
    dp.grid_size,
    dp.constraints_data,
    dp.difficulty_score,
    dp.difficulty_breakdown,
    dp.puzzle_data
  FROM daily_puzzles dp
  WHERE dp.date = CURRENT_DATE 
    AND dp.grid_size = puzzle_grid_size;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's attempt for today's puzzle
CREATE OR REPLACE FUNCTION get_user_daily_attempt(puzzle_grid_size TEXT)
RETURNS TABLE (
  attempt_id INTEGER,
  daily_puzzle_id INTEGER,
  grid_state JSONB,
  is_completed BOOLEAN,
  completion_time INTEGER,
  score INTEGER,
  hints_used INTEGER,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    dpa.id,
    dpa.daily_puzzle_id,
    dpa.grid_state,
    dpa.is_completed,
    dpa.completion_time,
    dpa.score,
    dpa.hints_used,
    dpa.started_at,
    dpa.completed_at
  FROM daily_puzzle_attempts dpa
  JOIN daily_puzzles dp ON dpa.daily_puzzle_id = dp.id
  WHERE dpa.user_id = auth.uid()
    AND dp.date = CURRENT_DATE
    AND dp.grid_size = puzzle_grid_size;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
