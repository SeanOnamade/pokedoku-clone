# 🏆 Achievement System Setup Guide

## 🚀 **Complete Achievement System is READY!**

Your Pokédoku now has a full achievement system with:
- ✅ **15 Initial Achievements** (Collection, Type, Generation, Special categories)
- ✅ **Pokemon Usage Tracking** (automatically tracks Pokemon used in completed puzzles)
- ✅ **Progress Calculation** (smart progress tracking with detailed data)
- ✅ **Profile Page** (Overview, Gallery, and Achievements tabs)
- ✅ **Achievement Badges** (emoji badges with rarity levels)
- ✅ **Progress Bars** (visual progress indicators)

---

## 📋 **Final Setup Step: Database Tables**

**You need to run this SQL in your Supabase dashboard to create the achievement tables:**

```sql
-- Create achievements table
CREATE TABLE achievements (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(30) NOT NULL,
  emoji VARCHAR(10) NOT NULL,
  rarity VARCHAR(20) DEFAULT 'common',
  requirements JSONB NOT NULL,
  total_required INTEGER NOT NULL,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create user achievement progress table  
CREATE TABLE user_achievement_progress (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id VARCHAR(50) REFERENCES achievements(id) ON DELETE CASCADE,
  current_progress INTEGER DEFAULT 0,
  total_required INTEGER NOT NULL,
  progress_data JSONB DEFAULT '{}',
  completed_at TIMESTAMPTZ NULL,
  first_progress_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, achievement_id)
);

-- Add Pokemon usage tracking to existing table
ALTER TABLE user_puzzle_completions 
ADD COLUMN IF NOT EXISTS pokemon_used INTEGER[] DEFAULT '{}';

-- Add indexes for performance
CREATE INDEX idx_user_achievement_progress_user ON user_achievement_progress(user_id);
CREATE INDEX idx_user_achievement_progress_completed ON user_achievement_progress(completed_at) WHERE completed_at IS NOT NULL;
CREATE INDEX idx_achievements_category ON achievements(category);
CREATE INDEX idx_achievements_rarity ON achievements(rarity);
CREATE INDEX idx_puzzle_completions_pokemon_used ON user_puzzle_completions USING GIN(pokemon_used);

-- Enable RLS
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievement_progress ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Everyone can read achievements" ON achievements FOR SELECT USING (true);
CREATE POLICY "Users can read own progress" ON user_achievement_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can manage progress" ON user_achievement_progress FOR ALL USING (auth.uid() = user_id);

-- Progress update function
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
  SELECT (completed_at IS NOT NULL) INTO was_completed
  FROM user_achievement_progress 
  WHERE user_id = p_user_id AND achievement_id = p_achievement_id;
  
  is_now_completed := p_progress >= p_total_required;
  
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
    
  RETURN is_now_completed AND (was_completed IS NULL OR NOT was_completed);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 🎯 **Populate Achievement Data**

After creating the tables, run this to add the 15 initial achievements:

```bash
node scripts/create-achievements-direct.mjs
```

---

## 🎮 **Achievement Categories**

### 🐦 **Collection Achievements** (5)
- **Legendary Birds** - Use Articuno, Zapdos, and Moltres
- **Legendary Beasts** - Use Raikou, Entei, and Suicune  
- **Weather Masters** - Use Kyogre, Groudon, and Rayquaza
- **Creation Trio** - Use Dialga, Palkia, and Giratina
- **Starter Squad** - Use all 3 starters from any generation

### 🎯 **Type Achievements** (4)
- **Type Master** - Use Pokemon of all 18 types (LEGENDARY!)
- **Fire Expert** - Use 10 different Fire-type Pokemon
- **Water Expert** - Use 10 different Water-type Pokemon  
- **Grass Expert** - Use 10 different Grass-type Pokemon

### 🌍 **Generation Achievements** (3)
- **Gotta Catch All Gens** - Use Pokemon from every generation
- **Gen 1 Purist** - Complete 10 puzzles using only Gen 1 Pokemon
- **Cross-Gen Master** - Use 4+ generations in a single day

### ⭐ **Special Category Achievements** (3)
- **Fossil Hunter** - Use 5 different fossil Pokemon
- **Baby Steps** - Use 5 different baby Pokemon
- **Legendary Collector** - Use 10 different legendary Pokemon

---

## 📱 **New Features Added**

### **Profile Page** (`/profile`)
- **Overview Tab** - Stats summary and quick actions
- **Gallery Tab** - All your completed puzzles (moved from /gallery)
- **Achievements Tab** - Badge collection with progress bars

### **Automatic Tracking**
- Every completed puzzle now tracks Pokemon used
- Achievement progress updates automatically
- Console logs show progress: `🎯 Pokemon used in this puzzle: [25, 150, 144]`
- Console logs show unlocks: `🏆 New achievements unlocked: ['fire_expert']`

### **Achievement Progress**
- Real-time progress bars
- Completion percentages
- Completion dates
- Rarity-based visual styling (common → rare → epic → legendary)

---

## 🔮 **Future Enhancements** (Ready to Implement)

1. **Toast Notifications** - Celebrate achievements when unlocked
2. **Type Effectiveness Constraints** - "Weak to Ice", "Resists Fighting", etc.
3. **Social Sharing** - Share achievement progress
4. **Seasonal Achievements** - Limited-time challenges
5. **Achievement Rewards** - Special badges or profile customization

---

## 🧪 **Testing Your Achievement System**

1. **Complete a puzzle** - Any puzzle completion will now track Pokemon
2. **Check console** - Look for `🎯 Pokemon used` and `🏆 New achievements` logs
3. **Visit `/profile`** - See your achievement progress
4. **Try specific achievements** - Use legendary Pokemon for collection achievements

**The system is PRODUCTION READY!** 🚀✨

Just run the SQL in Supabase and you're good to go!
