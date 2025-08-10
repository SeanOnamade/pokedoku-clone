# 🛠️ Development Guide

Complete guide for setting up, developing, and contributing to Pokédoku.

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18.0 or higher
- **npm** 9.0 or higher  
- **Git** for version control
- **Supabase account** (free tier works)

### 1. Clone & Install
```bash
git clone https://github.com/your-username/pokedoku-clone.git
cd pokedoku-clone
npm install
```

### 2. Environment Setup
Copy the example environment file:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Setup
Run the database schema (one-time setup):
```bash
# Connect to your Supabase project SQL editor and run:
# docs/schema.sql (complete schema)
```

### 4. Start Development
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) - you're ready to develop! 🎉

## 📁 Project Structure Deep Dive

```
src/
├── app/                     # Next.js 14 App Router
│   ├── page.tsx            # Home page with game selection
│   ├── gallery/            # Puzzle gallery feature
│   │   ├── page.tsx        # Gallery main page
│   │   └── components/     # Gallery-specific components
│   │       ├── PuzzleCard.tsx          # Gallery card display
│   │       ├── PuzzleModal.tsx         # Detailed puzzle view
│   │       ├── FilterBar.tsx           # Gallery filters
│   │       ├── MiniGridPreview.tsx     # Small grid preview
│   │       ├── PuzzleCardSkeleton.tsx  # Loading states
│   │       └── EmptyState.tsx          # Empty gallery states
│   ├── globals.css         # Global styles + CSS variables
│   └── layout.tsx          # Root layout with providers
│
├── components/              # Shared React components
│   ├── AuthProvider.tsx    # Authentication context & state
│   ├── AuthModal.tsx       # Sign in/up modal
│   ├── Header.tsx          # App header with navigation
│   ├── PuzzleGrid.tsx      # Main interactive game grid
│   ├── PokemonSelector.tsx # Pokemon search & selection
│   ├── DailyPuzzleMode.tsx # Daily puzzle wrapper
│   ├── SettingsModal.tsx   # Settings & preferences
│   ├── DifficultyBar.tsx   # Visual difficulty indicator
│   └── CompletionModal.tsx # Puzzle completion celebration
│
├── lib/                    # Core utility libraries
│   ├── supabase.ts         # Supabase client configuration
│   ├── constraints.ts      # Constraint validation engine
│   ├── puzzleGenerator.ts  # Puzzle generation algorithms
│   ├── scoring.ts          # Scoring & grading system
│   ├── galleryService.ts   # Gallery data management
│   ├── userSettings.ts     # Settings persistence
│   ├── fuzzySearch.ts      # Pokemon search algorithms
│   ├── dailyPuzzles.ts     # Daily puzzle utilities
│   └── utils.ts            # General utilities
│
├── types/                  # TypeScript definitions
│   ├── pokemon.ts          # Pokemon data types
│   ├── puzzle.ts           # Puzzle & constraint types
│   ├── scoring.ts          # Scoring system types
│   └── gallery.ts          # Gallery & completion types
│
├── contexts/               # React context providers
│   └── SettingsContext.tsx # Global settings state
│
├── __tests__/              # Comprehensive test suite
│   ├── components/         # Component unit tests
│   │   ├── AuthModal.test.tsx
│   │   ├── PuzzleGrid.test.tsx
│   │   └── PokemonSelector.test.tsx
│   ├── lib/               # Library unit tests
│   │   ├── constraints.test.ts
│   │   ├── scoring.test.ts
│   │   ├── puzzleGenerator.test.ts
│   │   └── fuzzySearch.test.ts
│   ├── integration/       # End-to-end tests
│   │   └── puzzle-workflow.test.tsx
│   └── test-utils/        # Testing utilities
│       └── test-utils.tsx
│
└── docs/                  # Documentation
    ├── API.md            # API documentation
    ├── DATABASE.md       # Database schema docs
    └── DEVELOPMENT.md    # This file
```

## 🔧 Development Scripts

### Core Scripts
```bash
# Development
npm run dev              # Start dev server with hot reload
npm run build           # Production build
npm run start           # Start production server
npm run lint            # ESLint code quality
npm run type-check      # TypeScript type checking

# Testing
npm test                # Run Jest test suite
npm run test:watch      # Run tests in watch mode
npm run test:coverage   # Generate coverage report

# Database Management  
npm run migrate:forms   # Add Pokemon forms (regional/mega)
npm run fix:generations # Fix Pokemon generation data
npm run check:database  # Verify database integrity
```

### Database Scripts (Advanced)
```bash
# Pokemon Data Management
npm run migrate:megas           # Add Mega Evolution data
npm run fix:regional-forms      # Fix regional form generations  
npm run check:evolution-stages  # Verify evolution stages
npm run check:megas            # Check Mega Pokemon data

# Data Analysis
npm run analyze:constraints    # Analyze constraint coverage
npm run check:duplicates      # Find duplicate Pokemon
npm run verify:completeness   # Check data completeness
```

## 🎯 Key Development Patterns

### 1. Component Architecture
```typescript
// components/ExampleComponent.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { useSettings } from '@/contexts/SettingsContext';

interface Props {
  title: string;
  onComplete?: (data: any) => void;
}

export default function ExampleComponent({ title, onComplete }: Props) {
  const { user } = useAuth();
  const { settings } = useSettings();
  const [loading, setLoading] = useState(false);

  // Component logic here
  
  return (
    <div className="bg-white dark:bg-gray-800">
      {/* JSX here */}
    </div>
  );
}
```

### 2. Database Operations
```typescript
// lib/exampleService.ts
import { supabase } from '@/lib/supabase';

export async function fetchUserData(userId: string) {
  const { data, error } = await supabase
    .from('user_data')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error) {
    console.error('Database error:', error);
    throw new Error('Failed to fetch user data');
  }

  return data;
}
```

### 3. Testing Patterns
```typescript
// __tests__/components/ExampleComponent.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { TestWrapper } from '@/test-utils/test-utils';
import ExampleComponent from '@/components/ExampleComponent';

describe('ExampleComponent', () => {
  it('renders correctly', () => {
    render(
      <TestWrapper>
        <ExampleComponent title="Test" />
      </TestWrapper>
    );
    
    expect(screen.getByText('Test')).toBeInTheDocument();
  });

  it('handles user interaction', async () => {
    const mockComplete = jest.fn();
    
    render(
      <TestWrapper>
        <ExampleComponent title="Test" onComplete={mockComplete} />
      </TestWrapper>
    );
    
    fireEvent.click(screen.getByRole('button'));
    expect(mockComplete).toHaveBeenCalled();
  });
});
```

## 🎨 Styling Guidelines

### CSS Variables (Dark/Light Mode)
```css
/* app/globals.css */
:root {
  --bg-primary: #ffffff;
  --bg-secondary: #f8fafc;
  --text-primary: #1f2937;
  --text-secondary: #6b7280;
}

[data-theme="dark"] {
  --bg-primary: #1f2937;
  --bg-secondary: #111827;
  --text-primary: #f9fafb;
  --text-secondary: #d1d5db;
}
```

### Tailwind Usage
```typescript
// Use CSS variables for theme-aware styling
<div 
  className="p-4 rounded-lg border"
  style={{ 
    backgroundColor: 'var(--bg-primary)',
    color: 'var(--text-primary)' 
  }}
>
  {/* Content */}
</div>

// Responsive design patterns
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
  {/* Mobile-first responsive grid */}
</div>
```

## 🔍 Debugging & Development Tools

### Browser DevTools
- **React DevTools**: Essential for component debugging
- **Network Tab**: Monitor API calls and performance
- **Application Tab**: Check localStorage and session data

### Supabase Dashboard
- **Table Editor**: View and edit database records
- **SQL Editor**: Run custom queries
- **Authentication**: Manage test users
- **Logs**: Monitor database activity

### Development Logging
```typescript
// Add helpful logs during development
console.log('🔄 Generating puzzle...', { gridSize, difficulty });
console.log('✅ Puzzle generated:', puzzle);
console.error('❌ Error:', error);

// Use emoji prefixes for easy log filtering
```

## 🧪 Testing Strategy

### Test Categories
1. **Unit Tests**: Individual functions and components
2. **Integration Tests**: Component interactions and workflows  
3. **Database Tests**: Data operations and constraints
4. **Performance Tests**: Search and rendering performance

### Running Tests
```bash
# Run all tests
npm test

# Run specific test file
npm test PuzzleGrid.test.tsx

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Test Data Setup
```typescript
// __tests__/test-utils/mockData.ts
export const mockPokemon = [
  { id: 25, name: 'Pikachu', type1: 'Electric', region: 'Kanto' },
  { id: 6, name: 'Charizard', type1: 'Fire', type2: 'Flying', region: 'Kanto' }
];

export const mockUser = {
  id: 'test-user-id',
  email: 'test@example.com'
};
```

## 🔐 Environment Variables

### Required Variables
```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Optional: Custom endpoints
NEXT_PUBLIC_CUSTOM_API_URL=https://your-api.com
```

### Development vs Production
- **Development**: Use `.env.local` (git-ignored)
- **Production**: Set in Vercel dashboard or hosting platform
- **Testing**: Use `.env.test` for test-specific overrides

## 🚀 Performance Best Practices

### Image Optimization
```typescript
// Use Next.js Image component for Pokemon sprites
import Image from 'next/image';

<Image
  src={pokemon.sprite_url}
  alt={pokemon.name}
  width={96}
  height={96}
  loading="lazy"
  className="object-contain"
/>
```

### Code Splitting
```typescript
// Lazy load gallery components
import dynamic from 'next/dynamic';

const PuzzleGallery = dynamic(() => import('@/components/PuzzleGallery'), {
  loading: () => <GallerySkeleton />
});
```

### Database Query Optimization
```typescript
// Use select() to limit returned columns
const { data } = await supabase
  .from('pokemon')
  .select('id, name, sprite_url, type1, type2') // Only needed fields
  .limit(100);

// Use indexes for filtering
const { data } = await supabase
  .from('pokemon')
  .select('*')
  .eq('type1', 'Fire') // Indexed field
  .order('name');
```

## 🛠️ Common Development Tasks

### Adding a New Constraint Type
1. Update `types/puzzle.ts` with the new constraint
2. Add validation logic in `lib/constraints.ts`
3. Update puzzle generator in `lib/puzzleGenerator.ts`
4. Add tests in `__tests__/lib/constraints.test.ts`

### Adding a New Component
1. Create component file in appropriate directory
2. Add TypeScript interfaces for props
3. Implement responsive design with Tailwind
4. Add unit tests
5. Update Storybook (if using)

### Database Schema Changes
1. Update schema in `docs/DATABASE.md`
2. Run migration in Supabase SQL editor
3. Update TypeScript types
4. Add/update database tests
5. Document API changes

## 🤝 Contributing Guidelines

### Code Style
- Use TypeScript for all new code
- Follow ESLint configuration
- Use Prettier for formatting
- Write descriptive commit messages

### Pull Request Process
1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Make changes with tests
4. Run full test suite: `npm test`
5. Check linting: `npm run lint`
6. Commit: `git commit -m 'feat: add amazing feature'`
7. Push: `git push origin feature/amazing-feature`
8. Open Pull Request with description

### Commit Message Format
```
feat: add new puzzle difficulty selector
fix: resolve Pokemon search timeout issue
docs: update API documentation
test: add constraints validation tests
refactor: optimize puzzle generation algorithm
```

## 🐛 Troubleshooting

### Common Issues

**Database Connection Issues**
```bash
# Check environment variables
echo $NEXT_PUBLIC_SUPABASE_URL
echo $NEXT_PUBLIC_SUPABASE_ANON_KEY

# Verify Supabase connection
npm run check:database
```

**Build Errors**
```bash
# Clear cache and reinstall
rm -rf .next node_modules package-lock.json
npm install
npm run build
```

**Test Failures**
```bash
# Run tests with verbose output
npm test -- --verbose

# Clear Jest cache
npm test -- --clearCache
```

### Getting Help
- 📖 Check existing documentation
- 🐛 Search GitHub issues  
- 💬 Ask in discussions
- 📧 Contact maintainers

Happy coding! 🎮✨

