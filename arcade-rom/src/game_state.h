#ifndef GAME_STATE_H
#define GAME_STATE_H

#include <vector>
#include <string>
#include <memory>
#include <cstdint>
#include <SDL2/SDL.h>
#include "pokemon_data.h"
#include "common.h"

// Forward declaration to avoid circular dependency
class PuzzleGenerator;

// All enums moved to common.h to avoid duplicates

struct PuzzleCell {
    int pokemonId = -1;  // -1 means empty
    bool isCorrect = false;
    bool isSelected = false;
};

struct PuzzleConstraint {
    std::string type;
    std::string description;
};

class GameState {
private:
    GameMode currentMode;
    DifficultyLevel difficulty;
    GridSize gridSize;
    
    // Puzzle state
    std::vector<std::vector<PuzzleCell>> grid;
    std::vector<PuzzleConstraint> rowConstraints;
    std::vector<PuzzleConstraint> columnConstraints;
    int selectedRow;
    int selectedColumn;
    
    // Game metrics
    int score;
    int hintsUsed;
    int wrongGuesses;
    Uint32 startTime;
    Uint32 currentTime;
    bool puzzleCompleted;
    
    // Pokemon selection
    std::vector<const Pokemon*> availablePokemon;
    int pokemonSelectorIndex;
    std::string pokemonSearchFilter;
    
    // Pokedex state
    int pokedexIndex;
    PokemonType pokedexTypeFilter;
    Region pokedexRegionFilter;
    
    // Menu state
    int menuSelection;
    
    // Attract mode
    Uint32 attractModeTimer;
    bool attractModeActive;
    
    // Puzzle generator (pointer to avoid incomplete type)
    std::unique_ptr<PuzzleGenerator> puzzleGenerator;
    
public:
    GameState();
    ~GameState();
    
    // Initialization
    bool initialize();
    void reset();
    
    // Game loop
    void update();
    
    // Mode management
    void setMode(GameMode mode);
    GameMode getMode() const { return currentMode; }
    
    // Puzzle management
    void generateNewPuzzle();
    void validatePuzzle();
    bool isPuzzleComplete() const;
    void clearPuzzle();
    
    // Input handling
    void handleMovement(int deltaX, int deltaY);
    void handleSelect();
    void handleCancel();
    void cycleDifficulty();
    void cycleGridSize();
    void togglePokedex();
    
    // Pokemon selection
    void openPokemonSelector();
    void closePokemonSelector();
    void selectPokemon(int pokemonId);
    void filterPokemon(const std::string& filter);
    
    // Getters for rendering
    const std::vector<std::vector<PuzzleCell>>& getGrid() const { return grid; }
    const std::vector<PuzzleConstraint>& getRowConstraints() const { return rowConstraints; }
    const std::vector<PuzzleConstraint>& getColumnConstraints() const { return columnConstraints; }
    int getSelectedRow() const { return selectedRow; }
    int getSelectedColumn() const { return selectedColumn; }
    int getScore() const { return score; }
    int getHintsUsed() const { return hintsUsed; }
    int getWrongGuesses() const { return wrongGuesses; }
    Uint32 getElapsedTime() const;
    DifficultyLevel getDifficulty() const { return difficulty; }
    GridSize getGridSize() const { return gridSize; }
    int getMenuSelection() const { return menuSelection; }
    bool isPuzzleCompleted() const { return puzzleCompleted; }
    
    // Pokemon/Pokedex getters
    const std::vector<const Pokemon*>& getAvailablePokemon() const { return availablePokemon; }
    int getPokemonSelectorIndex() const { return pokemonSelectorIndex; }
    const Pokemon* getCurrentPokemon() const;
    int getPokedexIndex() const { return pokedexIndex; }
    
    // Attract mode
    bool isAttractModeActive() const { return attractModeActive; }
    void startAttractMode();
    void stopAttractMode();
    
private:
    // Helper functions
    void initializeGrid();
    void generateConstraints();
    void updateAvailablePokemon();
    bool validateCell(int row, int col, int pokemonId);
    void calculateScore();
    void updateAttractMode();
    void generateFallbackPuzzle();
    
    // Constraint validation helpers
    bool pokemonMatchesConstraint(const Pokemon* pokemon, const PuzzleConstraint& constraint);
    std::vector<const Pokemon*> getPokemonByType(PokemonType type);
    std::vector<const Pokemon*> getPokemonByRegion(Region region);
    std::vector<const Pokemon*> getPokemonByGeneration(int generation);
};

#endif // GAME_STATE_H
