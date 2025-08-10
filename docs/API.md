# 🔗 API Documentation

This document outlines the key APIs and data flows in the Pokédoku application.

## 📊 Supabase Database API

### Pokemon Data

#### Get All Pokemon
```typescript
const { data: pokemon } = await supabase
  .from('pokemon')
  .select('*')
  .order('id');
```

**Response**: Array of Pokemon objects with complete data including:
- `id`, `name`, `sprite_url`
- `type1`, `type2` (primary and secondary types)
- `generation`, `region`, `evolution_stage`
- `is_starter`, `is_legendary`, `is_mythical`, etc.

#### Search Pokemon by Constraints
```typescript
const { data } = await supabase
  .from('pokemon')
  .select('*')
  .eq('type1', 'Fire')
  .eq('region', 'Kanto');
```

### Daily Puzzles

#### Get Today's Daily Puzzle
```typescript
const { data: puzzle } = await supabase
  .from('daily_puzzles')
  .select('*')
  .eq('date', today)
  .eq('grid_size', '3x3')
  .single();
```

**Response**: Daily puzzle object containing:
- `id`, `date`, `grid_size`, `difficulty`
- `constraints_data`: Row and column constraints
- `difficulty_score`: Numerical difficulty rating

#### Save User Daily Attempt
```typescript
const { data } = await supabase
  .from('user_daily_attempts')
  .upsert({
    user_id,
    daily_puzzle_id,
    grid_state: currentGrid,
    is_completed: false
  });
```

### User Settings

#### Get User Settings
```typescript
const { data: settings } = await supabase
  .from('user_settings')
  .select('settings')
  .eq('user_id', userId)
  .single();
```

#### Update User Settings
```typescript
const { data } = await supabase
  .from('user_settings')
  .upsert({
    user_id: userId,
    settings: settingsObject
  });
```

### Gallery & Completions

#### Save Puzzle Completion
```typescript
const { data } = await supabase
  .from('user_puzzle_completions')
  .insert({
    user_id,
    puzzle_type: 'daily', // or 'random'
    grid_size: '3x3',
    completed_grid: finalGrid,
    score: 1500,
    grade: 'A+',
    completion_time: 120000, // milliseconds
    hints_used: 2,
    wrong_guesses: 1
  });
```

#### Get User Gallery
```typescript
const { data, count } = await supabase
  .from('user_puzzle_completions')
  .select('*', { count: 'exact' })
  .eq('user_id', userId)
  .order('completed_at', { ascending: false })
  .range(startIndex, endIndex);
```

## 🔍 Internal APIs

### Constraint Engine

#### Validate Pokemon Against Constraints
```typescript
import { ConstraintEngine } from '@/lib/constraints';

const engine = new ConstraintEngine(allPokemon);
const isValid = engine.validatePokemon(pokemon, rowConstraint, colConstraint);
```

**Supported Constraint Types**:
- **Types**: `Fire`, `Water`, `Electric`, etc.
- **Regions**: `Kanto`, `Johto`, `Hoenn`, etc.
- **Generations**: `Gen 1`, `Gen 2`, etc.
- **Evolution Stages**: `Basic`, `First`, `Second`, `Final`
- **Special Categories**: `Starter`, `Legendary`, `Mythical`, `Fossil`, `Ultra-Beast`, `Pseudo-Legendary`

### Puzzle Generator

#### Generate New Puzzle
```typescript
import { generatePuzzle } from '@/lib/puzzleGenerator';

const puzzle = await generatePuzzle({
  gridSize: '3x3',
  difficulty: 'medium',
  allPokemon: pokemonData
});
```

**Returns**:
```typescript
{
  gridSize: '3x3',
  constraints: {
    rows: ['Fire', 'Water', 'Grass'],
    columns: ['Kanto', 'Johto', 'Hoenn']
  },
  difficulty: 'medium',
  difficultyScore: 0.65
}
```

### Scoring System

#### Calculate Score
```typescript
import { calculateScore } from '@/lib/scoring';

const result = calculateScore({
  completionTime: 120000, // milliseconds
  hintsUsed: 2,
  wrongGuesses: 1,
  gridSize: '3x3',
  difficultyScore: 0.65,
  hardGuessingMode: false
});
```

**Returns**:
```typescript
{
  baseScore: 1000,
  timeBonus: 200,
  accuracyBonus: 150,
  difficultyMultiplier: 1.3,
  finalScore: 1755,
  grade: 'A+',
  maxPossibleScore: 2600,
  factors: {
    time: { score: 200, description: "Fast completion" },
    accuracy: { score: 150, description: "Few mistakes" },
    // ...
  }
}
```

### Fuzzy Search

#### Search Pokemon
```typescript
import { fuzzySearchPokemon } from '@/lib/fuzzySearch';

const results = await fuzzySearchPokemon('char', allPokemon, {
  maxResults: 10,
  threshold: 0.3
});
```

**Returns**: Array of Pokemon objects ranked by relevance

## 🔐 Authentication Flow

### User Sign Up
```typescript
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password123'
});
```

### User Sign In
```typescript
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com', 
  password: 'password123'
});
```

### Get Current Session
```typescript
const { data: { session } } = await supabase.auth.getSession();
const user = session?.user;
```

## 📱 Client-Side State Management

### Settings Context
```typescript
import { useSettings } from '@/contexts/SettingsContext';

const { settings, updateSettings } = useSettings();
```

### Auth Provider
```typescript
import { useAuth } from '@/components/AuthProvider';

const { user, signIn, signOut, loading } = useAuth();
```

## 🛠️ Error Handling

### Database Errors
```typescript
const { data, error } = await supabase
  .from('pokemon')
  .select('*');

if (error) {
  console.error('Database error:', error.message);
  // Handle gracefully with fallback
}
```

### API Timeouts
```typescript
const timeoutPromise = new Promise((_, reject) =>
  setTimeout(() => reject(new Error('Search timeout')), 5000)
);

try {
  const result = await Promise.race([searchPromise, timeoutPromise]);
} catch (error) {
  if (error.message === 'Search timeout') {
    // Handle timeout with fallback search
  }
}
```

## 🎯 Rate Limiting & Performance

### Database Connection Pooling
- Supabase handles connection pooling automatically
- RLS policies ensure data security
- Indexed queries for optimal performance

### Client-Side Caching
- Pokemon data cached in memory after first load
- Settings cached in localStorage with database sync
- Gallery data paginated for performance

### Search Optimization
- Fuzzy search runs in-memory for speed
- Database fallback for comprehensive results
- Debounced search input (300ms delay)

