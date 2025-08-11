-- Shared Puzzles Schema
-- This creates the table structure for the puzzle sharing system

-- Main shared puzzles table
CREATE TABLE IF NOT EXISTS shared_puzzles (
  id SERIAL PRIMARY KEY,
  share_code VARCHAR(8) UNIQUE NOT NULL,
  creator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  grid_size VARCHAR(10) NOT NULL CHECK (grid_size IN ('2x2', '3x3', '4x4')),
  constraints JSONB NOT NULL,
  difficulty_score REAL,
  play_count INTEGER DEFAULT 0,
  total_ratings INTEGER DEFAULT 0,
  average_rating REAL DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Shared puzzle completions table
CREATE TABLE IF NOT EXISTS shared_puzzle_completions (
  id SERIAL PRIMARY KEY,
  shared_puzzle_id INTEGER REFERENCES shared_puzzles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  completion_time INTEGER, -- in milliseconds
  grade VARCHAR(3), -- S+, S, A, B, C, D, F
  hints_used INTEGER DEFAULT 0,
  pokemon_used JSONB, -- array of pokemon IDs used
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure one completion per user per shared puzzle
  UNIQUE(shared_puzzle_id, user_id)
);

-- Shared puzzle ratings table
CREATE TABLE IF NOT EXISTS shared_puzzle_ratings (
  id SERIAL PRIMARY KEY,
  shared_puzzle_id INTEGER REFERENCES shared_puzzles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure one rating per user per shared puzzle
  UNIQUE(shared_puzzle_id, user_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_shared_puzzles_share_code ON shared_puzzles(share_code);
CREATE INDEX IF NOT EXISTS idx_shared_puzzles_creator ON shared_puzzles(creator_id);
CREATE INDEX IF NOT EXISTS idx_shared_puzzles_featured ON shared_puzzles(is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_shared_puzzles_created_at ON shared_puzzles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shared_puzzles_play_count ON shared_puzzles(play_count DESC);
CREATE INDEX IF NOT EXISTS idx_shared_puzzles_rating ON shared_puzzles(average_rating DESC) WHERE total_ratings > 0;

CREATE INDEX IF NOT EXISTS idx_shared_puzzle_completions_user ON shared_puzzle_completions(user_id);
CREATE INDEX IF NOT EXISTS idx_shared_puzzle_completions_puzzle ON shared_puzzle_completions(shared_puzzle_id);

CREATE INDEX IF NOT EXISTS idx_shared_puzzle_ratings_user ON shared_puzzle_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_shared_puzzle_ratings_puzzle ON shared_puzzle_ratings(shared_puzzle_id);

-- Row Level Security (RLS) Policies

-- Enable RLS
ALTER TABLE shared_puzzles ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_puzzle_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE shared_puzzle_ratings ENABLE ROW LEVEL SECURITY;

-- Shared puzzles policies
CREATE POLICY "Anyone can view shared puzzles" ON shared_puzzles FOR SELECT USING (true);
CREATE POLICY "Users can create shared puzzles" ON shared_puzzles FOR INSERT WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "Creators can update their puzzles" ON shared_puzzles FOR UPDATE USING (auth.uid() = creator_id);
CREATE POLICY "Creators can delete their puzzles" ON shared_puzzles FOR DELETE USING (auth.uid() = creator_id);

-- Shared puzzle completions policies
CREATE POLICY "Users can view all completions" ON shared_puzzle_completions FOR SELECT USING (true);
CREATE POLICY "Users can create their own completions" ON shared_puzzle_completions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own completions" ON shared_puzzle_completions FOR UPDATE USING (auth.uid() = user_id);

-- Shared puzzle ratings policies
CREATE POLICY "Users can view all ratings" ON shared_puzzle_ratings FOR SELECT USING (true);
CREATE POLICY "Users can create their own ratings" ON shared_puzzle_ratings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own ratings" ON shared_puzzle_ratings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own ratings" ON shared_puzzle_ratings FOR DELETE USING (auth.uid() = user_id);

-- Function to generate unique share codes
CREATE OR REPLACE FUNCTION generate_share_code() RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result TEXT := '';
  i INTEGER;
  char_count INTEGER := length(chars);
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * char_count + 1)::INTEGER, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-generate share code on insert
CREATE OR REPLACE FUNCTION set_share_code() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.share_code IS NULL OR NEW.share_code = '' THEN
    LOOP
      NEW.share_code := generate_share_code();
      -- Check if this code already exists
      IF NOT EXISTS (SELECT 1 FROM shared_puzzles WHERE share_code = NEW.share_code) THEN
        EXIT;
      END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-generate share codes
CREATE TRIGGER trigger_set_share_code
  BEFORE INSERT ON shared_puzzles
  FOR EACH ROW
  EXECUTE FUNCTION set_share_code();

-- Function to update puzzle play count
CREATE OR REPLACE FUNCTION increment_play_count() RETURNS TRIGGER AS $$
BEGIN
  UPDATE shared_puzzles 
  SET play_count = play_count + 1, updated_at = NOW()
  WHERE id = NEW.shared_puzzle_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to increment play count on completion
CREATE TRIGGER trigger_increment_play_count
  AFTER INSERT ON shared_puzzle_completions
  FOR EACH ROW
  EXECUTE FUNCTION increment_play_count();

-- Function to update average rating
CREATE OR REPLACE FUNCTION update_average_rating() RETURNS TRIGGER AS $$
DECLARE
  avg_rating REAL;
  rating_count INTEGER;
BEGIN
  -- Calculate new average and count
  SELECT AVG(rating), COUNT(*) INTO avg_rating, rating_count
  FROM shared_puzzle_ratings 
  WHERE shared_puzzle_id = COALESCE(NEW.shared_puzzle_id, OLD.shared_puzzle_id);
  
  -- Update the shared puzzle
  UPDATE shared_puzzles 
  SET 
    average_rating = COALESCE(avg_rating, 0),
    total_ratings = rating_count,
    updated_at = NOW()
  WHERE id = COALESCE(NEW.shared_puzzle_id, OLD.shared_puzzle_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Triggers to update average rating
CREATE TRIGGER trigger_update_rating_on_insert
  AFTER INSERT ON shared_puzzle_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_average_rating();

CREATE TRIGGER trigger_update_rating_on_update
  AFTER UPDATE ON shared_puzzle_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_average_rating();

CREATE TRIGGER trigger_update_rating_on_delete
  AFTER DELETE ON shared_puzzle_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_average_rating();

