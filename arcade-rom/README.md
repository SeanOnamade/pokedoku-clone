# 🕹️ Pokédoku Arcade ROM

An arcade version of Pokédoku designed to run on MAME/Batocera systems.

## 🎯 Project Goals

- **Standalone arcade experience** - No internet, databases, or accounts needed
- **Classic arcade controls** - Joystick and buttons for authentic feel  
- **Embedded Pokemon data** - All 1,150+ Pokemon built into the ROM
- **Random puzzle generation** - Infinite gameplay with configurable difficulty
- **Optional Pokedex** - Browse Pokemon with arcade-style interface
- **Batocera compatible** - Easy deployment to Raspberry Pi arcade systems

## 🏗️ Architecture

### Core Components
- **Puzzle Engine** - Ported from TypeScript, generates solvable puzzles
- **Pokemon Database** - Static data extracted from Supabase  
- **Constraint System** - Validates Pokemon against type/region/generation rules
- **SDL2 Graphics** - Cross-platform rendering for Linux ARM64
- **Arcade Controls** - Joystick + 6 button layout

### Target Platform
- **Hardware**: Raspberry Pi 5 (ARM64)
- **OS**: Batocera Linux (retro gaming distribution)
- **Display**: 320x240 or 640x480 CRT-friendly resolution
- **Controls**: 8-way joystick + 6 action buttons
- **Audio**: Simple beeper/chip sounds

## 📁 Directory Structure

```
arcade-rom/
├── README.md              # This file
├── CMakeLists.txt        # C++ build configuration  
├── .gitignore           # ROM-specific ignore rules
├── data/                # Pokemon data and extraction
│   ├── extract-pokemon.js
│   ├── pokemon.json
│   └── pokemon.h
├── src/                 # C++ source code
│   ├── main.cpp
│   ├── pokemon_data.h
│   ├── puzzle_engine.cpp
│   ├── graphics.cpp
│   ├── input.cpp
│   └── audio.cpp
├── assets/              # Game assets
│   ├── sprites/         # Pokemon sprites (converted)
│   ├── sounds/          # Sound effects
│   └── fonts/           # Arcade fonts
├── build/               # Compiled binaries (gitignored)
├── scripts/             # Build and deployment
│   ├── build.sh
│   ├── extract-data.js
│   └── package-rom.sh
└── docs/                # Documentation
    ├── CONTROLS.md
    ├── BUILDING.md
    └── DEPLOYMENT.md
```

## 🚀 Development Phases

### Phase 1: Data & Setup ✅
- [x] Project structure
- [ ] Pokemon data extraction from Supabase
- [ ] C++ project setup with SDL2
- [ ] Cross-compilation for ARM64

### Phase 2: Core Port
- [ ] Puzzle generation logic (TS → C++)
- [ ] Pokemon constraint validation
- [ ] Basic SDL2 rendering
- [ ] Joystick input handling

### Phase 3: Game Implementation  
- [ ] Grid-based puzzle interface
- [ ] Pokemon selection system
- [ ] Score/timer display
- [ ] Difficulty selection

### Phase 4: Arcade Polish
- [ ] Attract mode (demo gameplay)
- [ ] CRT shader effects
- [ ] Arcade-style sounds
- [ ] "Insert Coin" simulation

### Phase 5: Deployment
- [ ] Raspberry Pi 5 compilation
- [ ] Batocera integration testing
- [ ] Final ROM packaging

## 🎮 Planned Features

### Core Gameplay
- **Random Puzzles**: Generate 2x2, 3x3, 4x4 grids
- **Difficulty Modes**: Easy, Medium, Hard constraint selection
- **Infinite Play**: No daily limits, pure arcade experience

### Arcade Experience  
- **Attract Mode**: Automated demo when idle
- **High Scores**: Local leaderboard (stored in NVRAM)
- **CRT Effects**: Scanlines, phosphor glow for authenticity
- **Coin System**: Optional credit-based play

### Optional Features
- **Pokedex Browser**: Explore Pokemon by type/region
- **Statistics**: Track completion times and accuracy
- **Sound Effects**: Classic arcade bleeps and bloops

## 🛠️ Building

See [docs/BUILDING.md](docs/BUILDING.md) for detailed build instructions.

## 🎯 Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Batocera installation guide.

---

**Note**: This is a separate project from the main Pokédoku web app. All development happens in isolation to avoid affecting the original codebase.
