# 🚀 Pokedoku Clone Setup Guide

## Quick Start (Without Supabase)

The app will work without Supabase for basic gameplay, but you'll need it for user authentication and data persistence.

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

The app will run at http://localhost:3000 with:
- ✅ Working grid interface
- ✅ Pokemon selection from PokeAPI
- ✅ Puzzle completion detection
- ❌ No user authentication
- ❌ No data persistence
- ❌ No leaderboards

## Full Setup (With Supabase)

### 1. Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Wait for setup to complete

### 2. Set Up Database
1. Go to SQL Editor in Supabase dashboard
2. Copy content from `sql/schema.sql`
3. Run the SQL to create tables

### 3. Get Credentials
1. Go to Settings > API in your Supabase project
2. Copy Project URL and anon public key

### 4. Configure Environment
Create `.env.local` file in project root:
```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

### 5. Run App
```bash
npm run dev
```

## Troubleshooting

### Common Issues

**App crashes on startup:**
- Check that you have Node.js 18+ installed
- Delete `node_modules` and run `npm install` again

**Pokemon don't load:**
- Check internet connection
- PokeAPI might be slow - wait a few seconds

**Authentication doesn't work:**
- Verify Supabase credentials in `.env.local`
- Check Supabase project is active

**Build fails:**
- Run `npm run lint` to check for errors
- Check TypeScript errors with `npm run type-check`

### Performance Tips

1. **Pokemon Loading**: First-time Pokemon fetches are slow. They'll be cached for faster subsequent loads.

2. **Mobile Performance**: The app is optimized for mobile but may be slower on older devices.

3. **Memory Usage**: The app automatically manages Pokemon cache size to prevent memory leaks.

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production  
- `npm run start` - Start production server
- `npm run lint` - Check code quality
- `npm run type-check` - Check TypeScript errors

## Architecture Overview

```
Frontend (Next.js)
├── PuzzleGrid - Main game interface
├── PokemonSelector - Pokemon selection modal
├── AuthProvider - User authentication
└── ErrorBoundary - Error handling

Backend (Supabase)
├── Authentication - User sign in/up
├── Pokemon Cache - Cached PokeAPI data
├── Game Sessions - Score tracking
└── User Profiles - User stats

External
└── PokeAPI - Pokemon data source
```

## Need Help?

1. Check browser console for error messages
2. Verify environment variables are set correctly
3. Check Supabase dashboard for database issues
4. Try clearing browser cache and localStorage