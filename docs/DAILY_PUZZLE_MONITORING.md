# Daily Puzzle Monitoring Guide

## How to Verify Daily Puzzles Are Working

### 1. GitHub Actions Monitoring

**Check Daily Runs:**
- Go to: `https://github.com/SeanOnamade/pokedoku-clone/actions/workflows/daily-puzzles.yml`
- Look for green checkmarks on daily runs
- Scheduled time: **00:05 UTC daily** (5 minutes after midnight)

**If a Run Fails:**
1. Click on the failed run
2. Check the "Generate daily puzzles" step for error messages
3. Common issues:
   - Supabase credentials expired
   - Network connectivity issues
   - Database schema changes

### 2. Database Verification

**Check Supabase Dashboard:**
- Go to your Supabase project → Table Editor → `daily_puzzles`
- Verify new entries for today's date
- Should see 3 puzzles per day: 2x2, 3x3, 4x4
- Each puzzle should have:
  - `date`: Today's date (YYYY-MM-DD)
  - `grid_size`: 2x2, 3x3, or 4x4
  - `constraints_data`: Valid constraint objects
  - `solutions`: Array of valid Pokemon solutions
  - `difficulty_score`: Number between 0-1

**Expected Daily Pattern:**
```
Date: 2025-08-10
- Row 1: 2x2 puzzle (difficulty ~0.3)
- Row 2: 3x3 puzzle (difficulty ~0.5) 
- Row 3: 4x4 puzzle (difficulty ~0.8)
```

### 3. App Functionality Test

**Test in Your Live App:**
1. Visit the daily puzzles page
2. Verify all three grid sizes load
3. Check that constraints display correctly
4. Test placing Pokemon to ensure validation works
5. Confirm puzzle is solvable

**Red Flags:**
- Empty constraints
- No valid solutions
- App crashes when loading daily puzzle
- Same puzzle appearing multiple days

### 4. Manual Generation (Backup)

**If Automation Fails:**
```bash
# Generate today's puzzles manually
node scripts/generate-daily-puzzles-simple.mjs

# Generate for specific date
node scripts/generate-daily-puzzles-simple.mjs 2025-08-15

# Force regenerate if puzzles exist
node scripts/generate-daily-puzzles-simple.mjs --force
```

### 5. Troubleshooting Common Issues

**Environment Variables Missing:**
- Symptoms: "Missing required environment variables" error
- Solution: Check GitHub repository secrets are set
- Verify: `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`

**Database Connection Issues:**
- Symptoms: "Failed to connect to Supabase" or timeout errors
- Solution: Check Supabase project status and credentials
- Verify: Project isn't paused, credentials are valid

**Puzzle Generation Logic Errors:**
- Symptoms: Empty solutions array or invalid constraints
- Solution: Check Pokemon data consistency in database
- Verify: All required Pokemon fields are populated

**Scheduling Not Working:**
- Symptoms: No new puzzles appearing daily
- Solution: Check GitHub Actions is enabled for the repository
- Verify: Repository has not exceeded GitHub Actions limits

### 6. Success Metrics

**Daily Health Check:**
- ✅ Workflow runs successfully at 00:05 UTC
- ✅ 3 new puzzles appear in database each day
- ✅ All puzzles have valid constraints and solutions
- ✅ App loads daily puzzles without errors
- ✅ Users can complete puzzles successfully

**Weekly Review:**
- Check success rate of automated runs (should be >95%)
- Verify puzzle variety (constraints should vary each day)
- Monitor user engagement with daily puzzles
- Review any support tickets related to daily puzzles

### 7. Emergency Contacts

**If Critical Issues Occur:**
1. **Immediate**: Run manual generation script
2. **Short-term**: Investigate and fix automation
3. **Long-term**: Improve monitoring and alerting

**Key Repository Locations:**
- Workflow: `.github/workflows/daily-puzzles.yml`
- Script: `scripts/generate-daily-puzzles-simple.mjs`
- Documentation: `docs/DEPLOYMENT.md`
- Monitoring: This file

---

*Last Updated: August 9, 2025*
*Next Review: Check weekly for the first month, then monthly*
