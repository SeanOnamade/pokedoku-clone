# Deployment Guide - Pokedoku Clone

This guide will walk you through deploying your Pokedoku Clone to Vercel with Supabase.

## Prerequisites

1. **Supabase Project**: You should already have a Supabase project set up with your database
2. **Git Repository**: Your code should be in a Git repository (GitHub, GitLab, or Bitbucket)
3. **Vercel Account**: Create a free account at [vercel.com](https://vercel.com)

## Step 1: Prepare Your Supabase Database

### Ensure Your Database is Production-Ready

1. **Verify Database Schema**: Make sure your database has all tables created:
   ```bash
   # If not already done, run the schema
   # In Supabase Dashboard → SQL Editor, run: sql/schema.sql
   ```

2. **Migrate Pokemon Data**: Ensure your Pokemon data is populated:
   ```bash
   # Run these locally to check your database
   npm run check:database
   npm run check:regional-forms
   npm run check:megas
   ```

3. **Configure Row Level Security (RLS)**: 
   - Go to Supabase Dashboard → Authentication → Settings
   - Ensure RLS is enabled for your tables
   - Check that your RLS policies allow public reads for pokemon data

## Step 2: Get Your Supabase Credentials

1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **API**
3. Copy these values:
   - **Project URL** (starts with `https://`)
   - **anon/public key** (starts with `eyJ...`)

## Step 3: Deploy to Vercel

### Option A: Deploy via Vercel Dashboard (Recommended)

1. **Connect Your Repository**:
   - Go to [vercel.com](https://vercel.com) and sign in
   - Click "New Project"
   - Import your Git repository
   - Select your pokedoku-clone repository

2. **Configure Build Settings**:
   - Framework: Next.js (auto-detected)
   - Build Command: `npm run build` (auto-detected)
   - Output Directory: `.next` (auto-detected)

3. **Add Environment Variables**:
   - In the Vercel dashboard, go to your project
   - Navigate to **Settings** → **Environment Variables**
   - Add these variables:
     ```
     NEXT_PUBLIC_SUPABASE_URL = your_supabase_project_url
     NEXT_PUBLIC_SUPABASE_ANON_KEY = your_supabase_anon_key
     ```

4. **Deploy**:
   - Click "Deploy"
   - Wait for the build to complete (usually 2-3 minutes)

### Option B: Deploy via Vercel CLI

1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**:
   ```bash
   vercel login
   ```

3. **Deploy**:
   ```bash
   vercel
   ```
   - Follow the prompts
   - Set environment variables when prompted

## Step 4: Configure Environment Variables

After deployment, you'll need to add your environment variables:

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add the following variables:

| Name | Value | Environment |
|------|-------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | Production, Preview, Development |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key | Production, Preview, Development |

## Step 5: Test Your Deployment

1. **Visit Your Live Site**: Click the domain Vercel provides (e.g., `your-app.vercel.app`)

2. **Test Core Functionality**:
   - ✅ Page loads without errors
   - ✅ Grid size selector works
   - ✅ Pokemon search works
   - ✅ Timer displays correctly (now with minutes!)
   - ✅ Authentication works (sign up/sign in)
   - ✅ Puzzle validation works

3. **Check Console for Errors**:
   - Open browser DevTools (F12)
   - Look for any console errors
   - Verify Supabase connection is working

## Step 6: Set Up Custom Domain (Optional)

1. **Purchase a Domain**: From any domain registrar
2. **Add Domain in Vercel**:
   - Go to project Settings → Domains
   - Add your custom domain
   - Follow DNS configuration instructions

## Step 7: Enable Analytics (Optional)

1. **Vercel Analytics**:
   - Go to project dashboard
   - Navigate to Analytics tab
   - Enable Vercel Analytics for free usage insights

## Continuous Deployment

Once set up, Vercel will automatically:
- Deploy when you push to your main branch
- Create preview deployments for pull requests
- Run your build and tests automatically

## Troubleshooting

### Common Issues:

1. **Build Fails**:
   ```bash
   # Test build locally first
   npm run build
   npm run start
   ```

2. **Environment Variables Not Working**:
   - Ensure variable names start with `NEXT_PUBLIC_`
   - Redeploy after adding environment variables
   - Check capitalization and spelling

3. **Supabase Connection Issues**:
   - Verify your Supabase URL and key are correct
   - Check that your Supabase project is not paused
   - Ensure RLS policies allow public access to pokemon data

4. **Database Empty**:
   - Run your migration scripts to populate Pokemon data
   - Check Supabase logs for any errors

### Useful Commands:

```bash
# Test production build locally
npm run build && npm run start

# Check for linting issues
npm run lint

# Run tests before deploying
npm run test

# Type checking
npm run type-check
```

## Performance Optimization

Your app is already optimized with:
- ✅ Next.js 14 with App Router
- ✅ Automatic code splitting
- ✅ Image optimization configured
- ✅ Tailwind CSS purging
- ✅ TypeScript for type safety

## Monitoring

After deployment, monitor:
- **Vercel Analytics**: User behavior and performance
- **Supabase Dashboard**: Database usage and performance
- **Vercel Functions**: API response times
- **Console Errors**: Check for runtime issues

---

Your Pokedoku Clone should now be live! 🎉

**Next Steps**:
- Share your live URL with friends to test
- Monitor usage and performance
- Consider implementing daily puzzles and leaderboards
- Add social sharing features

If you encounter any issues, check the Vercel deployment logs in your dashboard.
