# Deployment Guide

## GitHub Actions Setup

### Required Repository Secrets

For the daily puzzle generation workflow to work, you must configure these GitHub repository secrets:

1. Go to: `Settings → Secrets and variables → Actions`
2. Add these secrets:

| Secret Name | Description | Where to Find |
|-------------|-------------|---------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | Supabase Dashboard → Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key for database access | Supabase Dashboard → Settings → API → Service Role (secret) |

### Workflow Files

- **Daily Puzzles**: `.github/workflows/daily-puzzles.yml`
  - Runs daily at 00:05 UTC
  - Can be manually triggered
  - Requires Supabase secrets

- **CI/CD**: `.github/workflows/ci.yml` 
  - Runs on every push/PR
  - Tests, builds, and validates code

### Manual Daily Puzzle Generation

If the workflow fails, you can manually generate puzzles:

```bash
# Install dependencies
npm ci

# Build the project  
npm run build

# Generate today's puzzles
node scripts/generate-daily-puzzles-simple.mjs

# Generate specific date
node scripts/generate-daily-puzzles-simple.mjs 2024-01-15

# Force regeneration
node scripts/generate-daily-puzzles-simple.mjs --force
```

### Vercel Deployment

The app is configured for Vercel deployment with:

- **Build Command**: `npm run build`
- **Output Directory**: `.next`
- **Node Version**: 18.x or 20.x
- **Environment Variables**: Set in Vercel dashboard
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Troubleshooting

**Daily Puzzle Generation Fails:**
1. Check GitHub repository secrets are configured
2. Verify Supabase credentials are correct
3. Check workflow logs for specific errors
4. Manual test with `npm run build` followed by script execution

**Build Failures:**
1. Check all dependencies are in `package.json`
2. Verify TypeScript types are correct
3. Run `npm run lint` and `npm run type-check` locally
4. Check for missing environment variables

**Deployment Issues:**
1. Verify Vercel environment variables match GitHub secrets
2. Check build logs in Vercel dashboard
3. Ensure all API routes are working
4. Test database connectivity

## Monitoring

- **GitHub Actions**: Monitor workflow runs in the Actions tab
- **Vercel**: Check deployment status and logs in Vercel dashboard
- **Supabase**: Monitor database usage and API calls in Supabase dashboard

## Security Notes

- Never commit `.env.local` or actual secret values to the repository
- Rotate Supabase keys if compromised
- Use principle of least privilege for service role permissions
- Regularly review and audit access logs
