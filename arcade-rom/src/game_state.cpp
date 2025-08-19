#include "game_state.h"
#include "pokemon_data.h"
#include "puzzle_engine.h"
#include "common.h"
#include <iostream>
#include <algorithm>
#include <random>
#include <SDL2/SDL.h>

GameState::GameState() 
    : currentMode(GameMode::MAIN_MENU)
    , difficulty(DifficultyLevel::DIFFICULTY_MEDIUM)
    , gridSize(GridSize::GRID_3X3)
    , selectedRow(0)
    , selectedColumn(0)
    , score(0)
    , hintsUsed(0)
    , wrongGuesses(0)
    , startTime(0)
    , currentTime(0)
    , puzzleCompleted(false)
    , pokemonSelectorIndex(0)
    , pokedexIndex(0)
    , pokedexTypeFilter(TYPE_NORMAL)
    , pokedexRegionFilter(REGION_KANTO)
    , menuSelection(0)
    , attractModeTimer(0)
    , attractModeActive(false) {
}

GameState::~GameState() {
}

bool GameState::initialize() {
    std::cout << "🎯 Initializing Game State..." << std::endl;
    
    // Initialize puzzle generator
    puzzleGenerator = std::make_unique<PuzzleGenerator>();
    if (!puzzleGenerator->initialize()) {
        std::cout << "❌ Failed to initialize puzzle generator" << std::endl;
        return false;
    }
    
    // Initialize grid
    initializeGrid();
    
    // Start attract mode
    startAttractMode();
    
    std::cout << "✅ Game State initialized" << std::endl;
    return true;
}

void GameState::reset() {
    score = 0;
    hintsUsed = 0;
    wrongGuesses = 0;
    puzzleCompleted = false;
    selectedRow = 0;
    selectedColumn = 0;
    
    // Clear grid
    initializeGrid();
    
    std::cout << "🔄 Game state reset" << std::endl;
}

void GameState::update() {
    currentTime = SDL_GetTicks();
    
    if (attractModeActive) {
        updateAttractMode();
    }
}

void GameState::setMode(GameMode mode) {
    if (currentMode != mode) {
        std::cout << "🎮 Switching to mode: " << static_cast<int>(mode) << std::endl;
        currentMode = mode;
        
        // Mode-specific initialization
        switch (mode) {
            case GameMode::PUZZLE_GAME:
                if (startTime == 0) {
                    startTime = SDL_GetTicks();
                }
                stopAttractMode();
                break;
            case GameMode::ATTRACT_MODE:
                startAttractMode();
                break;
            default:
                stopAttractMode();
                break;
        }
    }
}

void GameState::generateNewPuzzle() {
    std::cout << "🧩 Generating new puzzle: " << gridSizeToString(gridSize) 
              << " " << difficultyToString(difficulty) << std::endl;
    
    try {
        // Generate puzzle using the puzzle generator
        GeneratedPuzzle puzzle = puzzleGenerator->generateRandomPuzzle(gridSize, difficulty);
        
        // Convert to our internal format
        rowConstraints.clear();
        columnConstraints.clear();
        
        int dimension = static_cast<int>(gridSize);
        for (int i = 0; i < dimension; i++) {
            PuzzleConstraint rowConstraint;
            rowConstraint.type = "constraint";
            rowConstraint.description = puzzle.constraints.rows[i];
            rowConstraints.push_back(rowConstraint);
            
            PuzzleConstraint colConstraint;
            colConstraint.type = "constraint";
            colConstraint.description = puzzle.constraints.columns[i];
            columnConstraints.push_back(colConstraint);
        }
        
        // Reset game state
        reset();
        startTime = SDL_GetTicks();
        
        std::cout << "✅ New puzzle generated successfully!" << std::endl;
        
        // Switch to puzzle mode if not already there
        if (currentMode != GameMode::PUZZLE_GAME) {
            setMode(GameMode::PUZZLE_GAME);
        }
        
    } catch (const std::exception& e) {
        std::cout << "❌ Failed to generate puzzle: " << e.what() << std::endl;
        
        // Generate fallback puzzle
        generateFallbackPuzzle();
    }
}

void GameState::generateFallbackPuzzle() {
    std::cout << "🔧 Generating fallback puzzle..." << std::endl;
    
    rowConstraints.clear();
    columnConstraints.clear();
    
    // Simple fallback constraints that we know work
    int dimension = static_cast<int>(gridSize);
    const char* types[] = {"Fire", "Water", "Grass", "Electric"};
    const char* gens[] = {"Gen 1", "Gen 2", "Gen 3", "Gen 4"};
    
    for (int i = 0; i < dimension && i < 4; i++) {
        PuzzleConstraint rowConstraint;
        rowConstraint.type = "type";
        rowConstraint.description = types[i];
        rowConstraints.push_back(rowConstraint);
        
        PuzzleConstraint colConstraint;
        colConstraint.type = "generation";
        colConstraint.description = gens[i];
        columnConstraints.push_back(colConstraint);
    }
    
    reset();
    startTime = SDL_GetTicks();
}

void GameState::validatePuzzle() {
    // Check if all cells are filled and correct
    int dimension = static_cast<int>(gridSize);
    bool allFilled = true;
    bool allCorrect = true;
    
    for (int row = 0; row < dimension; row++) {
        for (int col = 0; col < dimension; col++) {
            const PuzzleCell& cell = grid[row][col];
            
            if (cell.pokemonId < 0) {
                allFilled = false;
            } else {
                // Validate this cell
                const Pokemon* pokemon = &POKEMON_DATABASE[cell.pokemonId];
                
                // Convert constraints to Constraint objects for validation
                Constraint rowConstraint = ConstraintEngine::stringToConstraint(rowConstraints[row].description.c_str());
                Constraint colConstraint = ConstraintEngine::stringToConstraint(columnConstraints[col].description.c_str());
                
                bool valid = ConstraintEngine::validateConstraint(pokemon, rowConstraint) &&
                           ConstraintEngine::validateConstraint(pokemon, colConstraint);
                
                // Update cell correctness
                grid[row][col].isCorrect = valid;
                
                if (!valid) {
                    allCorrect = false;
                }
            }
        }
    }
    
    // Update puzzle completion status
    if (allFilled && allCorrect) {
        if (!puzzleCompleted) {
            puzzleCompleted = true;
            calculateScore();
            std::cout << "🎉 Puzzle completed! Score: " << score << std::endl;
        }
    } else {
        puzzleCompleted = false;
    }
}

bool GameState::isPuzzleComplete() const {
    return puzzleCompleted;
}

void GameState::clearPuzzle() {
    initializeGrid();
    score = 0;
    hintsUsed = 0;
    wrongGuesses = 0;
    puzzleCompleted = false;
    startTime = SDL_GetTicks();
}

void GameState::handleMovement(int deltaX, int deltaY) {
    if (currentMode == GameMode::PUZZLE_GAME) {
        int dimension = static_cast<int>(gridSize);
        
        // Move selection in grid
        selectedColumn = std::max(0, std::min(dimension - 1, selectedColumn + deltaX));
        selectedRow = std::max(0, std::min(dimension - 1, selectedRow + deltaY));
        
    } else if (currentMode == GameMode::MAIN_MENU) {
        // Navigate menu
        const int numMenuItems = 5;
        menuSelection += deltaY;
        if (menuSelection < 0) menuSelection = numMenuItems - 1;
        if (menuSelection >= numMenuItems) menuSelection = 0;
        
    } else if (currentMode == GameMode::POKEDEX) {
        // Navigate Pokédex
        pokedexIndex += deltaY;
        if (pokedexIndex < 0) pokedexIndex = POKEMON_COUNT - 1;
        if (pokedexIndex >= POKEMON_COUNT) pokedexIndex = 0;
    }
}

void GameState::handleSelect() {
    if (currentMode == GameMode::MAIN_MENU) {
        switch (menuSelection) {
            case 0: // New Puzzle
                generateNewPuzzle();
                break;
            case 1: // Pokédex
                setMode(GameMode::POKEDEX);
                break;
            case 2: // Difficulty
                cycleDifficulty();
                break;
            case 3: // Grid Size
                cycleGridSize();
                break;
            case 4: // Exit
                // Would exit the game - for now just stay in menu
                break;
        }
    } else if (currentMode == GameMode::PUZZLE_GAME) {
        // Open Pokemon selector for current cell
        openPokemonSelector();
    }
}

void GameState::handleCancel() {
    switch (currentMode) {
        case GameMode::PUZZLE_GAME:
        case GameMode::POKEDEX:
            setMode(GameMode::MAIN_MENU);
            break;
        case GameMode::MAIN_MENU:
            // Could exit game or do nothing
            break;
        default:
            setMode(GameMode::MAIN_MENU);
            break;
    }
}

void GameState::cycleDifficulty() {
    switch (difficulty) {
        case DifficultyLevel::DIFFICULTY_EASY:
            difficulty = DifficultyLevel::DIFFICULTY_MEDIUM;
            break;
        case DifficultyLevel::DIFFICULTY_MEDIUM:
            difficulty = DifficultyLevel::DIFFICULTY_HARD;
            break;
        case DifficultyLevel::DIFFICULTY_HARD:
            difficulty = DifficultyLevel::DIFFICULTY_EASY;
            break;
    }
    std::cout << "🎯 Difficulty changed to: " << difficultyToString(difficulty) << std::endl;
}

void GameState::cycleGridSize() {
    switch (gridSize) {
        case GridSize::GRID_2X2:
            gridSize = GridSize::GRID_3X3;
            break;
        case GridSize::GRID_3X3:
            gridSize = GridSize::GRID_4X4;
            break;
        case GridSize::GRID_4X4:
            gridSize = GridSize::GRID_2X2;
            break;
    }
    
    // Reinitialize grid for new size
    initializeGrid();
    
    std::cout << "📏 Grid size changed to: " << gridSizeToString(gridSize) << std::endl;
}

void GameState::togglePokedex() {
    if (currentMode == GameMode::POKEDEX) {
        setMode(GameMode::MAIN_MENU);
    } else {
        setMode(GameMode::POKEDEX);
    }
}

void GameState::openPokemonSelector() {
    // For now, just select a random Pokemon for demonstration
    std::random_device rd;
    std::mt19937 gen(rd());
    std::uniform_int_distribution<> dis(0, POKEMON_COUNT - 1);
    
    int pokemonId = dis(gen);
    selectPokemon(pokemonId);
}

void GameState::closePokemonSelector() {
    // Return to puzzle game
    setMode(GameMode::PUZZLE_GAME);
}

void GameState::selectPokemon(int pokemonId) {
    if (pokemonId >= 0 && pokemonId < POKEMON_COUNT) {
        // Place Pokemon in currently selected cell
        grid[selectedRow][selectedColumn].pokemonId = pokemonId;
        
        // Validate the puzzle
        validatePuzzle();
        
        std::cout << "🎯 Selected Pokemon: " << POKEMON_DATABASE[pokemonId].name 
                  << " for cell [" << selectedRow << "," << selectedColumn << "]" << std::endl;
    }
}

void GameState::filterPokemon(const std::string& filter) {
    (void)filter; // Suppress unused parameter warning
    
    // Update available Pokemon based on filter
    // For now, this is a placeholder
    updateAvailablePokemon();
}

Uint32 GameState::getElapsedTime() const {
    if (startTime == 0) return 0;
    return currentTime - startTime;
}

const Pokemon* GameState::getCurrentPokemon() const {
    if (pokedexIndex >= 0 && pokedexIndex < POKEMON_COUNT) {
        return &POKEMON_DATABASE[pokedexIndex];
    }
    return nullptr;
}

// isAttractModeActive() is defined inline in the header

void GameState::startAttractMode() {
    attractModeActive = true;
    attractModeTimer = SDL_GetTicks();
    setMode(GameMode::ATTRACT_MODE);
    std::cout << "🎪 Attract mode started" << std::endl;
}

void GameState::stopAttractMode() {
    attractModeActive = false;
    std::cout << "🎪 Attract mode stopped" << std::endl;
}

void GameState::initializeGrid() {
    int dimension = static_cast<int>(gridSize);
    
    grid.clear();
    grid.resize(dimension);
    
    for (int row = 0; row < dimension; row++) {
        grid[row].resize(dimension);
        for (int col = 0; col < dimension; col++) {
            grid[row][col].pokemonId = -1;  // Empty
            grid[row][col].isCorrect = false;
            grid[row][col].isSelected = false;
        }
    }
    
    // Reset selection to top-left
    selectedRow = 0;
    selectedColumn = 0;
}

void GameState::updateAvailablePokemon() {
    availablePokemon.clear();
    
    // For now, add all Pokemon (could be filtered later)
    for (int i = 0; i < POKEMON_COUNT; i++) {
        availablePokemon.push_back(&POKEMON_DATABASE[i]);
    }
}

void GameState::calculateScore() {
    // Simple scoring based on time, difficulty, and mistakes
    Uint32 timeSeconds = getElapsedTime() / 1000;
    
    int baseScore = 1000;
    int difficultyMultiplier = static_cast<int>(difficulty) + 1;
    int gridMultiplier = static_cast<int>(gridSize);
    
    // Time bonus (faster = better)
    int timeBonus = std::max(0, 300 - static_cast<int>(timeSeconds));
    
    // Penalty for mistakes
    int mistakePenalty = wrongGuesses * 50 + hintsUsed * 25;
    
    score = (baseScore * difficultyMultiplier * gridMultiplier + timeBonus) - mistakePenalty;
    score = std::max(0, score); // Don't go negative
}

void GameState::updateAttractMode() {
    // Simple attract mode animation
    Uint32 elapsed = currentTime - attractModeTimer;
    
    // Auto-advance attract mode every few seconds
    if (elapsed > 10000) { // 10 seconds
        attractModeTimer = currentTime;
    }
}
