#ifndef COMMON_H
#define COMMON_H

// Shared enums and types for Pokédoku Arcade ROM
// This prevents duplicate definitions across headers

// Game modes
enum class GameMode {
    MAIN_MENU,
    PUZZLE_GAME,
    POKEDEX,
    ATTRACT_MODE,
    GAME_OVER
};

// Difficulty levels
enum class DifficultyLevel {
    DIFFICULTY_EASY = 0,
    DIFFICULTY_MEDIUM,
    DIFFICULTY_HARD
};

// Grid sizes
enum class GridSize {
    GRID_2X2 = 2,
    GRID_3X3 = 3,
    GRID_4X4 = 4
};

// Constraint types
enum ConstraintType {
    CONSTRAINT_TYPE = 0,
    CONSTRAINT_REGION,
    CONSTRAINT_GENERATION,
    CONSTRAINT_EVOLUTION_STAGE,
    CONSTRAINT_SPECIAL,
    CONSTRAINT_MECHANICS
};

// Utility functions (declarations)
const char* difficultyToString(DifficultyLevel difficulty);
const char* gridSizeToString(GridSize gridSize);
DifficultyLevel stringToDifficulty(const char* difficultyStr);
GridSize stringToGridSize(const char* gridSizeStr);

#endif // COMMON_H

