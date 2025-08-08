# Daily Puzzles System Setup Guide

This guide explains how to set up and configure the automated daily puzzle system for your Pokédoku application.

## Overview

The daily puzzle system provides:
- **Automated puzzle generation** - New puzzles created daily at midnight UTC
- **User progress tracking** - Save/resume progress on daily puzzles
- **Completion scoring** - Score based on time, difficulty, and hints used
- **Statistics tracking** - Streaks, best scores, completion rates
- **Multiple grid sizes** - 2x2, 3x3, and 4x4 daily puzzles

## Database Setup

### 1. Run the Schema

Execute the SQL schema in your Supabase database:

```bash
# Copy the schema to your clipboard
cat docs/daily-puzzles-schema.sql

# Then paste and execute in your Supabase SQL editor
```

### 2. Verify Tables Created

After running the schema, you should have these new tables:
- `daily_puzzles` - Stores the generated daily puzzles
- `daily_puzzle_attempts` - Tracks user progress and completions
- `puzzle_generation_stats` - Logs generation performance metrics

### 3. Set Up RLS Policies

The schema includes Row Level Security (RLS) policies:
- Daily puzzles are publicly readable
- Users can only access their own attempts
- Generation stats are restricted to service role

## Environment Variables

Add these to your `.env.local` file:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Existing variables (keep these)
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
```

## Manual Puzzle Generation

### Generate Today's Puzzles

```bash
# Generate all grid sizes for today
node scripts/generate-daily-puzzles.mjs

# Generate for a specific date
node scripts/generate-daily-puzzles.mjs 2024-01-15

# Force regenerate even if puzzles exist
node scripts/generate-daily-puzzles.mjs --force
```

### Test the Generation

```bash
# Test the script works
node scripts/generate-daily-puzzles.mjs --help

# Generate test puzzles for tomorrow
node scripts/generate-daily-puzzles.mjs $(date -d "+1 day" +%Y-%m-%d)
```

## Automated Generation (GitHub Actions)

### 1. Set Repository Secrets

In your GitHub repository settings, add these secrets:
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key

### 2. Workflow Configuration

The workflow (`.github/workflows/daily-puzzles.yml`) will:
- Run automatically at 00:05 UTC daily
- Can be triggered manually from GitHub Actions tab
- Supports custom date and force regeneration options

### 3. Monitor the Workflow

- Check GitHub Actions tab for daily runs
- Failures will be logged for debugging
- Manual trigger available for testing

## Alternative Deployment Options

### Vercel Cron Jobs

If using Vercel, you can set up cron jobs instead:

1. Create `pages/api/cron/daily-puzzles.ts`:

```typescript
import { NextApiRequest, NextApiResponse } from 'next';
import { generateAllDailyPuzzles } from '@/lib/dailyPuzzles';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Verify cron secret
  if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await generateAllDailyPuzzles(today);
    
    res.status(200).json({
      success: result.success,
      date: today,
      puzzles: result.puzzles.length,
      errors: result.errors
    });
  } catch (error) {
    res.status(500).json({ error: 'Generation failed' });
  }
}
```

2. Add to `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/cron/daily-puzzles",
      "schedule": "5 0 * * *"
    }
  ]
}
```

### Railway/Other Platforms

For other platforms, use their cron job features or set up a separate service to call your generation endpoint.

## Usage in the Application

### Access Daily Puzzles

Users can access daily puzzles by:
1. Selecting "Daily Puzzle" mode from the homepage
2. Choosing their preferred grid size (2x2, 3x3, 4x4)
3. Playing the puzzle for that day

### Features Available

- **Progress Saving**: Automatically saves progress as users fill the grid
- **Completion Tracking**: Records completion time and score
- **Hint Tracking**: Counts hints used and applies scoring penalty
- **Statistics**: Shows streaks, best scores, and completion rates
- **One Puzzle Per Day**: Each user gets one attempt per daily puzzle

## Monitoring and Maintenance

### Check Generation Stats

Query the database to monitor generation performance:

```sql
-- Recent generation stats
SELECT * FROM puzzle_generation_stats 
ORDER BY created_at DESC 
LIMIT 10;

-- Daily puzzle availability
SELECT date, grid_size, difficulty_score 
FROM daily_puzzles 
WHERE date >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY date DESC, grid_size;
```

### Troubleshooting

**No puzzles generated:**
- Check environment variables
- Verify Supabase service role permissions
- Review GitHub Actions logs

**Generation taking too long:**
- Check puzzle generation stats table
- Consider adjusting generation parameters
- Monitor fallback usage rates

**Users can't see daily puzzles:**
- Verify RLS policies are correct
- Check user authentication status
- Ensure daily puzzles exist for today

## Configuration Options

### Difficulty Targeting

The system generates puzzles with different difficulty targets:
- 2x2: Easy puzzles
- 3x3: Medium puzzles  
- 4x4: Hard puzzles

### Scoring Algorithm

Score calculation considers:
- Base difficulty score (0-1000 points)
- Time bonus (faster = more points)
- Hint penalty (-50 points per hint)
- Minimum score of 100 points

### Customization

You can modify:
- Generation schedule in workflow file
- Difficulty targeting in `generateAllDailyPuzzles`
- Scoring algorithm in `calculateDailyPuzzleScore`
- UI components in `DailyPuzzleMode.tsx`

## Security Considerations

- Service role key should only be used server-side
- RLS policies prevent users from accessing others' data
- Generation stats are restricted to service role
- Daily puzzles are public (no sensitive data)
