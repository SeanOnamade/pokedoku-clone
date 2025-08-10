-- Achievement System Database Schema
-- This creates the complete achievement tracking system

-- Achievement definitions table
CREATE TABLE achievements (
  id VARCHAR(50) PRIMARY KEY, -- e.g., 'legendary_birds', 'type_master'
  name VARCHAR(100) NOT NULL, -- Display name
  description TEXT NOT NULL,
  category VARCHAR(30) NOT NULL, -- 'collection', 'type', 'generation', 'special'
  emoji VARCHAR(10) NOT NULL, -- Badge emoji
  rarity VARCHAR(20) DEFAULT 'common', -- 'common', 'rare', 'epic', 'legendary'
  requirements JSONB NOT NULL, -- Specific requirements (see examples below)
  total_required INTEGER NOT NULL, -- Total needed for completion
  sort_order INTEGER DEFAULT 0, -- For display ordering
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User achievement progress tracking
CREATE TABLE user_achievement_progress (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id VARCHAR(50) REFERENCES achievements(id) ON DELETE CASCADE,
  current_progress INTEGER DEFAULT 0,
  total_required INTEGER NOT NULL,
  progress_data JSONB DEFAULT '{}', -- Detailed progress info
  completed_at TIMESTAMPTZ NULL,
  first_progress_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, achievement_id)
);

-- Enhanced user_puzzle_completions to track Pokemon used
ALTER TABLE user_puzzle_completions 
ADD COLUMN IF NOT EXISTS pokemon_used INTEGER[] DEFAULT '{}';

-- Indexes for performance
CREATE INDEX idx_user_achievement_progress_user ON user_achievement_progress(user_id);
CREATE INDEX idx_user_achievement_progress_completed ON user_achievement_progress(completed_at) WHERE completed_at IS NOT NULL;
CREATE INDEX idx_achievements_category ON achievements(category);
CREATE INDEX idx_achievements_rarity ON achievements(rarity);
CREATE INDEX idx_puzzle_completions_pokemon_used ON user_puzzle_completions USING GIN(pokemon_used);

-- RLS policies
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievement_progress ENABLE ROW LEVEL SECURITY;

-- Everyone can read achievement definitions
CREATE POLICY "Everyone can read achievements" ON achievements FOR SELECT USING (true);

-- Users can only read their own progress
CREATE POLICY "Users can read own progress" ON user_achievement_progress 
  FOR SELECT USING (auth.uid() = user_id);

-- System can insert/update progress (for our backend functions)
CREATE POLICY "System can manage progress" ON user_achievement_progress 
  FOR ALL USING (auth.uid() = user_id);

-- Function to update achievement progress
CREATE OR REPLACE FUNCTION update_achievement_progress(
  p_user_id UUID,
  p_achievement_id VARCHAR(50),
  p_progress INTEGER,
  p_total_required INTEGER,
  p_progress_data JSONB DEFAULT '{}'
) RETURNS BOOLEAN AS $$
DECLARE
  was_completed BOOLEAN;
  is_now_completed BOOLEAN;
BEGIN
  -- Check if achievement was already completed
  SELECT (completed_at IS NOT NULL) INTO was_completed
  FROM user_achievement_progress 
  WHERE user_id = p_user_id AND achievement_id = p_achievement_id;
  
  -- Determine if it's now completed
  is_now_completed := p_progress >= p_total_required;
  
  -- Insert or update progress
  INSERT INTO user_achievement_progress (
    user_id, achievement_id, current_progress, total_required, 
    progress_data, completed_at, updated_at
  )
  VALUES (
    p_user_id, p_achievement_id, p_progress, p_total_required,
    p_progress_data, 
    CASE WHEN is_now_completed THEN NOW() ELSE NULL END,
    NOW()
  )
  ON CONFLICT (user_id, achievement_id) 
  DO UPDATE SET
    current_progress = EXCLUDED.current_progress,
    total_required = EXCLUDED.total_required,
    progress_data = EXCLUDED.progress_data,
    completed_at = CASE 
      WHEN EXCLUDED.current_progress >= EXCLUDED.total_required AND user_achievement_progress.completed_at IS NULL 
      THEN NOW() 
      ELSE user_achievement_progress.completed_at 
    END,
    updated_at = NOW();
    
  -- Return true if this was a new completion
  RETURN is_now_completed AND (was_completed IS NULL OR NOT was_completed);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
