# Daily Puzzles Testing Plan

This document outlines a comprehensive testing strategy for the daily puzzle system, including safe deployment procedures and validation steps.

## 🧪 Test Coverage Overview

### **Automated Tests (Added)**

#### 1. **API Functions (`src/__tests__/lib/dailyPuzzles.test.ts`)**
- ✅ `getTodaysPuzzle()` - Fetching daily puzzles
- ✅ `getUserDailyAttempt()` - User progress loading
- ✅ `saveUserAttempt()` - Progress saving and completion
- ✅ `generateDailyPuzzle()` - Single puzzle generation
- ✅ `generateAllDailyPuzzles()` - Batch generation
- ✅ `checkDailyPuzzlesExist()` - Existence validation
- ✅ `calculateDailyPuzzleScore()` - Scoring algorithm
- ✅ `getUserDailyStats()` - Statistics calculation

**Coverage:** 57 test cases covering all API functions, error handling, edge cases

#### 2. **React Component (`src/__tests__/components/DailyPuzzleMode.test.tsx`)**
- ✅ Loading states and error handling
- ✅ Puzzle display and user interaction
- ✅ Progress saving and completion flow
- ✅ Statistics display and timer functionality
- ✅ Grid size changes and data reloading

**Coverage:** 22 test cases covering all UI states and user interactions

#### 3. **Generation Script (`src/__tests__/scripts/generate-daily-puzzles.test.ts`)**
- ✅ Command line argument parsing
- ✅ Date validation and error handling
- ✅ Generation workflow and success/failure scenarios
- ✅ Performance metrics and logging

**Coverage:** 18 test cases covering script functionality and edge cases

### **Manual Testing Requirements**

#### 1. **Database Schema Validation**
```sql
-- Verify tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('daily_puzzles', 'daily_puzzle_attempts', 'puzzle_generation_stats');

-- Test RLS policies
-- (Run as regular user) Should fail:
INSERT INTO daily_puzzles (...) VALUES (...);

-- (Run as service role) Should succeed:
INSERT INTO daily_puzzles (...) VALUES (...);
```

#### 2. **Generation Script Integration**
```bash
# Test script help
node scripts/generate-daily-puzzles.mjs --help

# Test dry run (future date to avoid conflicts)
node scripts/generate-daily-puzzles.mjs 2025-01-01

# Test force regeneration
node scripts/generate-daily-puzzles.mjs 2025-01-01 --force
```

#### 3. **UI Integration Testing**
- [ ] Navigate to daily puzzle mode
- [ ] Test with no puzzles available (expected error state)
- [ ] Test with puzzles available (normal flow)
- [ ] Test progress saving (refresh page, progress should persist)
- [ ] Test completion flow (score calculation and display)
- [ ] Test multiple grid sizes

## 🛡️ Safe Deployment Strategy

### **Phase 1: Database Setup (SAFE)**

**Risk Level: LOW** - Only adds new tables, doesn't modify existing data

```sql
-- Run in Supabase SQL editor
-- Copy from docs/daily-puzzles-schema.sql
```

**Validation:**
```sql
-- Verify all tables created
\dt daily_*

-- Test basic functionality
SELECT get_todays_puzzle('3x3');
```

### **Phase 2: Backend Testing (SAFE)**

**Risk Level: LOW** - API functions are isolated from existing game logic

1. **Environment Setup:**
```bash
# Add to .env.local (don't commit)
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

2. **Run Tests:**
```bash
# Run new tests
npm test -- dailyPuzzles.test.ts
npm test -- DailyPuzzleMode.test.tsx
npm test -- generate-daily-puzzles.test.ts
```

3. **Manual API Testing:**
```typescript
// In browser console or Node.js script
import { getTodaysPuzzle } from './src/lib/dailyPuzzles.ts';
const puzzle = await getTodaysPuzzle('3x3');
console.log(puzzle); // Should be null (no puzzles generated yet)
```

### **Phase 3: Generation Testing (SAFE)**

**Risk Level: LOW** - Uses future dates to avoid conflicts

```bash
# Test generation for future date
node scripts/generate-daily-puzzles.mjs 2025-01-01

# Verify in database
SELECT * FROM daily_puzzles WHERE date = '2025-01-01';
```

### **Phase 4: UI Testing (SAFE)**

**Risk Level: VERY LOW** - UI gracefully handles missing puzzles

1. **Deploy UI changes** (existing random puzzle functionality unaffected)
2. **Test daily puzzle mode** (should show "no puzzle available" message)
3. **Verify random puzzle mode** still works normally

### **Phase 5: Production Generation (CAUTIOUS)**

**Risk Level: MEDIUM** - Generates real daily puzzles

```bash
# Generate tomorrow's puzzles first (safe)
node scripts/generate-daily-puzzles.mjs $(date -d "+1 day" +%Y-%m-%d)

# Then generate today's puzzles
node scripts/generate-daily-puzzles.mjs

# Verify generation worked
node scripts/generate-daily-puzzles.mjs --help # Should show generated puzzles
```

### **Phase 6: Automation Setup (SAFE)**

**Risk Level: LOW** - GitHub Actions only run on schedule

1. **Add repository secrets:**
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

2. **Test workflow manually** (GitHub Actions tab → Run workflow)

3. **Monitor first few automatic runs**

## 🔍 Validation Checklist

### **Database Validation**
- [ ] All 3 tables created successfully
- [ ] RLS policies working correctly
- [ ] Helper functions executable
- [ ] Triggers and constraints active

### **Generation Validation**
- [ ] Script runs without errors
- [ ] All 3 grid sizes generate successfully  
- [ ] Puzzles saved to database correctly
- [ ] Generation stats logged properly
- [ ] Force flag works as expected

### **UI Validation**
- [ ] Game mode selector displays correctly
- [ ] Daily puzzle mode loads properly
- [ ] Error states handle gracefully
- [ ] Progress saving works
- [ ] Completion flow functions
- [ ] Statistics display correctly
- [ ] Timer functions properly
- [ ] Back navigation works

### **Integration Validation**
- [ ] End-to-end flow: Generate → Load → Play → Complete
- [ ] Multiple users can play same puzzle
- [ ] User progress isolated correctly
- [ ] Scoring algorithm produces reasonable results
- [ ] Statistics accumulate properly

## 🚨 Rollback Plan

### **If Database Issues:**
```sql
-- Remove tables (CAUTION: This will lose all daily puzzle data)
DROP TABLE IF EXISTS puzzle_generation_stats CASCADE;
DROP TABLE IF EXISTS daily_puzzle_attempts CASCADE;
DROP TABLE IF EXISTS daily_puzzles CASCADE;
DROP FUNCTION IF EXISTS get_todays_puzzle(TEXT);
DROP FUNCTION IF EXISTS get_user_daily_attempt(TEXT);
```

### **If UI Issues:**
```typescript
// Temporarily disable daily puzzle mode
const gameMode = 'random'; // Force random mode only
```

### **If Generation Issues:**
- Disable GitHub Actions workflow
- Remove generation cron jobs
- Manually delete problematic puzzle records

### **Emergency Fixes:**
```sql
-- Disable RLS if needed
ALTER TABLE daily_puzzles DISABLE ROW LEVEL SECURITY;
ALTER TABLE daily_puzzle_attempts DISABLE ROW LEVEL SECURITY;

-- Clear all data and restart
TRUNCATE daily_puzzles, daily_puzzle_attempts, puzzle_generation_stats;
```

## 📊 Monitoring and Alerts

### **Key Metrics to Track**
1. **Generation Success Rate:** Should be >95%
2. **Generation Time:** Should be <30 seconds per puzzle
3. **User Engagement:** Daily active users on daily puzzles
4. **Completion Rate:** Percentage of started puzzles completed
5. **Error Rate:** API errors and UI exceptions

### **Database Monitoring**
```sql
-- Daily generation health check
SELECT 
    date,
    COUNT(*) as puzzles_generated,
    AVG(difficulty_score) as avg_difficulty
FROM daily_puzzles 
WHERE date >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY date 
ORDER BY date DESC;

-- User engagement metrics
SELECT 
    DATE(created_at) as date,
    COUNT(DISTINCT user_id) as active_users,
    COUNT(*) as total_attempts,
    COUNT(*) FILTER (WHERE is_completed = true) as completions
FROM daily_puzzle_attempts 
WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

### **Error Monitoring**
- Monitor GitHub Actions for generation failures
- Set up Vercel/hosting platform error alerts
- Track client-side errors in daily puzzle mode
- Monitor Supabase API error rates

## 🎯 Success Criteria

### **Technical Success**
- [ ] All automated tests pass (97+ tests total)
- [ ] No existing functionality broken
- [ ] Daily puzzles generate reliably
- [ ] User progress saves correctly
- [ ] Performance within acceptable limits

### **User Experience Success**
- [ ] Intuitive game mode selection
- [ ] Clear puzzle availability status
- [ ] Smooth progress saving/loading
- [ ] Engaging completion experience
- [ ] Helpful error messages

### **Business Success**
- [ ] Increased daily active users
- [ ] Higher user retention
- [ ] Social sharing of daily puzzles
- [ ] Community engagement around daily challenges

This comprehensive testing plan ensures safe deployment while maintaining high quality and user experience standards.
