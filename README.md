# Pokedoku Clone

A daily puzzle game combining Pokémon knowledge with grid-based logic puzzles, built with Next.js and Supabase.

## Features

- ✅ **Multiple Grid Sizes**: 2x2, 3x3, and 4x4 puzzle grids
- ✅ **Constraint System**: Pokemon must match both row and column requirements
- ✅ **Pokemon Integration**: Real Pokemon data from PokeAPI with local caching
- ✅ **User Authentication**: Simple email/password auth via Supabase
- ✅ **Responsive Design**: Mobile-first design with touch optimization
- ✅ **Smart Validation**: Backtracking algorithm ensures puzzles are solvable
- 🚧 **Daily Puzzles**: Automatically generated daily challenges
- 🚧 **Scoring System**: Track guesses and completion time
- 🚧 **Leaderboards**: Compete with other players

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

## How to Play

1. **Choose Grid Size**: Select 2x2, 3x3, or 4x4 grid
2. **Read Constraints**: Each row and column has specific requirements
3. **Select Pokemon**: Click a cell to choose a Pokemon that matches BOTH the row and column constraints
4. **Complete the Puzzle**: Fill all cells with valid Pokemon (no duplicates allowed)
5. **Check Your Score**: Lower guess count and faster time = better score!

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

- \`npm run dev\` - Start development server
- \`npm run build\` - Build for production
- \`npm run start\` - Start production server
- \`npm run lint\` - Run ESLint
- \`npm run type-check\` - Check TypeScript types

### Project Structure

\`\`\`
src/
├── app/                 # Next.js app directory
├── components/          # React components
│   ├── AuthProvider.tsx # Authentication context
│   ├── Header.tsx       # App header with auth
│   ├── PuzzleGrid.tsx   # Main game grid
│   └── PokemonSelector.tsx # Pokemon selection modal
├── lib/                 # Utility libraries
│   ├── supabase.ts      # Supabase client
│   ├── pokeapi.ts       # PokeAPI service
│   ├── constraints.ts   # Constraint validation engine
│   └── puzzleValidator.ts # Puzzle validation system
└── types/               # TypeScript type definitions
\`\`\`

### Key Components

- **ConstraintEngine**: Validates Pokemon against various constraint types
- **PuzzleValidator**: Uses backtracking to ensure puzzles are solvable
- **PokeAPIService**: Handles Pokemon data fetching and caching
- **AuthProvider**: Manages user authentication state

## Database Schema

The app uses several Supabase tables:

- \`pokemon_cache\` - Cached Pokemon data from PokeAPI
- \`puzzles\` - Daily and custom puzzles
- \`game_sessions\` - User game sessions and scores
- \`profiles\` - User profiles and statistics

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