# 🎮 Pokédoku Clone

A daily puzzle game combining Pokémon knowledge with grid-based logic puzzles, built with Next.js and Supabase.

## 🚀 [**Live Demo**](https://your-vercel-url.vercel.app) 

*Replace with your actual Vercel URL*

## ✨ Features

### 🎯 Core Gameplay
- ✅ **Multiple Grid Sizes**: 2x2, 3x3, and 4x4 puzzle grids
- ✅ **Smart Constraint System**: Pokemon must match both row and column requirements
- ✅ **Advanced Difficulty Analysis**: Dynamic difficulty scoring based on cell complexity
- ✅ **Hard Guessing Mode**: Optional mode where wrong guesses are allowed and tracked

### 📱 User Experience  
- ✅ **Responsive Design**: Mobile-first with touch optimization and perfect mobile modal sizing
- ✅ **Dark/Light Mode**: Full theme support with system preference detection
- ✅ **Customizable Settings**: Default difficulty, grid size, hints toggle, and theme preferences
- ✅ **Progress Auto-Save**: Never lose progress across sessions, tab changes, or grid switches

### 🎮 Game Modes
- ✅ **Daily Puzzles**: Fresh automatically-generated daily challenges with GitHub Actions
- ✅ **Random Puzzles**: Infinite puzzle generation with configurable difficulty
- ✅ **Puzzle Gallery**: View and browse your completed puzzle history with filtering

### 🏆 Scoring & Progression
- ✅ **Comprehensive Scoring**: Performance-based with time, accuracy, and difficulty multipliers
- ✅ **Letter Grading**: S+, S, A+, A, B+, B, C+, C, D ranking system
- ✅ **Detailed Analytics**: Track hints used, wrong guesses, completion time, and performance
- ✅ **Completion History**: Full gallery of solved puzzles with mini-grid previews

### 🔍 Pokemon Integration
- ✅ **Complete Pokemon Database**: All 1,150+ Pokemon including regional forms and Mega Evolutions
- ✅ **Advanced Search**: Fuzzy search with intelligent fallback and timeout handling
- ✅ **Smart Validation**: Backtracking algorithm ensures all puzzles are solvable
- ✅ **Accurate Data**: Correct generations, types, and evolution stages for all forms

### 👤 User Management
- ✅ **User Authentication**: Secure email/password auth via Supabase
- ✅ **Profile System**: User initials, progress tracking, and settings synchronization
- ✅ **Data Persistence**: Settings and puzzle completions saved across devices

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Supabase (Auth + Database + Real-time)
- **Pokemon Data**: PokeAPI with local caching
- **Deployment**: Vercel + Supabase Cloud

## Setup Instructions

### 1. Clone the Repository

\`\`\`bash
git clone <your-repo-url>
cd pokedoku-clone
npm install
\`\`\`

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. In the SQL Editor, run the schema from \`sql/schema.sql\`
3. Get your project URL and anon key from Settings > API

### 3. Environment Variables

Create a \`.env.local\` file in the root directory:

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
\`\`\`

### 4. Run the Development Server

\`\`\`bash
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) to see the application.

## 🎯 How to Play

### Basic Gameplay
1. **Choose Mode**: Select Daily Puzzle for today's challenge or Random Puzzle for practice
2. **Pick Grid Size**: Choose between 2x2, 3x3, or 4x4 grid (in Random mode)
3. **Read Constraints**: Each row and column has specific requirements (type, region, generation, etc.)
4. **Select Pokemon**: Click a cell to search and choose a Pokemon that matches BOTH constraints
5. **Complete the Puzzle**: Fill all cells with valid Pokemon (no duplicates allowed)
6. **Get Scored**: Earn points based on time, accuracy, and difficulty - aim for S+ grade!

### 🎮 Game Modes
- **📅 Daily Mode**: New puzzles every day, locked difficulty, compare with others
- **🎲 Random Mode**: Infinite puzzles, choose your difficulty and grid size
- **🏆 Gallery**: Browse your completed puzzle history with detailed stats

### ⚙️ Settings & Customization
- **🎨 Theme**: Dark, Light, or Auto (follows system)
- **🧩 Defaults**: Set preferred difficulty and grid size for random puzzles
- **💡 Hints**: Toggle hint system on/off
- **🎯 Hard Mode**: Allow wrong guesses for extra challenge

### Example

In a 3x3 grid:
- **Row 1**: Fire-type Pokemon
- **Row 2**: Water-type Pokemon  
- **Row 3**: Grass-type Pokemon
- **Column 1**: Kanto region Pokemon
- **Column 2**: Johto region Pokemon
- **Column 3**: Hoenn region Pokemon

Cell [0,0] needs a **Fire-type Pokemon from Kanto** (like Charmander, Charmeleon, or Charizard).

## Game Rules

- Each cell must satisfy BOTH its row and column constraint
- No duplicate Pokemon allowed in the entire grid
- All Pokemon must be from the official PokeAPI database
- Only Pokemon that match constraints will be selectable

## Development

### Available Scripts

#### Development & Testing
- \`npm run dev\` - Start development server
- \`npm run build\` - Build for production
- \`npm run start\` - Start production server
- \`npm run lint\` - Run ESLint
- \`npm run type-check\` - Check TypeScript types
- \`npm test\` - Run Jest test suite

#### Database Management
- \`npm run migrate:forms\` - Migrate all Pokemon forms (regional, alternate, Mega)
- \`npm run migrate:megas\` - Add Mega Evolution data
- \`npm run fix:mega-generations\` - Fix Mega Pokemon generations to match base forms
- \`npm run fix:regional-forms\` - Fix regional form generations
- \`npm run check:regional-forms\` - Check regional form data integrity

#### Data Analysis
- \`npm run check:database\` - Verify Pokemon data in database
- \`npm run check:evolution-stages\` - Check evolution stage assignments
- \`npm run check:megas\` - Verify Mega Evolution data

### 📁 Project Structure

\`\`\`
src/
├── app/                    # Next.js app directory
│   ├── gallery/           # Puzzle gallery pages & components
│   │   ├── page.tsx       # Gallery main page
│   │   └── components/    # Gallery-specific components
│   └── globals.css        # Global styles & CSS variables
├── components/             # Shared React components
│   ├── AuthProvider.tsx   # Authentication context & state
│   ├── Header.tsx         # App header with navigation
│   ├── PuzzleGrid.tsx     # Main interactive game grid
│   ├── PokemonSelector.tsx # Pokemon search & selection modal
│   ├── DailyPuzzleMode.tsx # Daily puzzle logic & state
│   └── SettingsModal.tsx  # Settings & preferences UI
├── lib/                   # Core utility libraries
│   ├── supabase.ts        # Supabase client & database
│   ├── constraints.ts     # Constraint validation engine  
│   ├── puzzleGenerator.ts # Puzzle generation algorithms
│   ├── scoring.ts         # Scoring & grading system
│   ├── galleryService.ts  # Gallery data management
│   ├── userSettings.ts    # Settings persistence
│   └── fuzzySearch.ts     # Pokemon search algorithms
├── types/                 # TypeScript type definitions
│   ├── pokemon.ts         # Pokemon-related types
│   ├── puzzle.ts          # Puzzle & constraint types
│   └── gallery.ts         # Gallery & completion types
├── __tests__/             # Comprehensive test suite
│   ├── components/        # Component tests
│   ├── lib/              # Library unit tests
│   └── integration/       # End-to-end workflow tests
└── contexts/              # React context providers
    └── SettingsContext.tsx # Global settings state
\`\`\`

### 🔧 Key Components & Architecture

- **🧩 PuzzleGenerator**: Advanced algorithms for generating solvable puzzles with difficulty analysis
- **🔍 ConstraintEngine**: Validates Pokemon against 15+ constraint types (type, region, generation, evolution, etc.)
- **⚡ FuzzySearch**: Intelligent Pokemon search with Levenshtein distance and fallback mechanisms
- **🏆 ScoringSystem**: Comprehensive performance analysis with letter grades and detailed breakdowns
- **📊 GalleryService**: Manages puzzle completion history with pagination and filtering
- **⚙️ SettingsSystem**: Cross-device settings synchronization with localStorage fallback
- **🔐 AuthProvider**: Secure user authentication with progress persistence
- **📱 ResponsiveUI**: Mobile-first design with perfect touch optimization

## 🗄️ Database Schema

The app uses several Supabase tables with full RLS (Row Level Security):

### Core Tables
- **\`pokemon\`** - Complete Pokemon database (1,150+ entries)
  - All forms: regional, alternate, Mega evolutions
  - Accurate generations, types, evolution stages
  - Comprehensive constraint data for puzzle generation

- **\`daily_puzzles\`** - Auto-generated daily challenges
  - Archived puzzles with historical access
  - GitHub Actions automation for daily generation
  - Constraint data and difficulty scores

- **\`user_daily_attempts\`** - User progress on daily puzzles
  - Progress auto-save across sessions
  - Completion tracking and scoring
  - User-specific puzzle state

- **\`user_puzzle_completions\`** - Gallery completion history
  - Both daily and random puzzle completions  
  - Detailed performance metrics and scoring
  - Filterable completion history

- **\`user_settings\`** - Cross-device settings sync
  - Theme preferences, default difficulty
  - Hint settings and hard mode toggles
  - localStorage fallback support

### Pokemon Data Features

- **Complete Form Coverage**: All regional forms (Alolan, Galarian, Hisuian, Paldean), alternate forms (Urshifu, Toxtricity, Rotom), and Mega Evolutions
- **Accurate Generations**: Regional forms show their introduction generation (e.g., Alolan forms = Gen 7), Mega forms show base Pokemon generation
- **Evolution Stages**: Clear "first", "second", "third" stage system for evolution-based puzzles
- **Type Accuracy**: All forms have correct type combinations including regional variants

## 🚀 Recent Major Updates

### Version 2.0.0 - Complete Game System (2024)

- ✅ **Comprehensive Scoring System**: Performance-based grading with S+ to D rankings
- ✅ **Puzzle Gallery**: Complete history browser with filtering and pagination
- ✅ **Settings System**: Full customization with cross-device sync
- ✅ **Hard Guessing Mode**: Optional mode allowing wrong guesses for extra challenge
- ✅ **Mobile Optimization**: Perfect responsive design with touch optimization
- ✅ **Auto-Save Progress**: Never lose progress across sessions or navigation
- ✅ **Difficulty Analysis**: Advanced cell complexity scoring with visual indicators

### Version 1.1.0 - Enhanced Pokemon Database (2024)

- ✅ **Fixed Regional Form Generations**: All 52 regional forms with correct generations
- ✅ **Added Mega Evolutions**: 41 Mega forms with accurate base generations  
- ✅ **Complete Form Coverage**: Urshifu, Toxtricity, and all Rotom forms added
- ✅ **Evolution Stage System**: Clear "first", "second", "third" stage classifications
- ✅ **100% Test Coverage**: Comprehensive test suite with 204 passing tests
- ✅ **Database Tooling**: Complete migration scripts and validation systems

## Contributing

1. Fork the repository
2. Create a feature branch (\`git checkout -b feature/amazing-feature\`)
3. Commit your changes (\`git commit -m 'Add amazing feature'\`)
4. Push to the branch (\`git push origin feature/amazing-feature\`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Disclaimer

This project is not affiliated with Nintendo, Game Freak, or The Pokémon Company. All Pokémon names, images, and data are the property of their respective owners and are used for educational and entertainment purposes only under fair use.