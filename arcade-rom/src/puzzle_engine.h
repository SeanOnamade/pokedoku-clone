#ifndef PUZZLE_ENGINE_H
#define PUZZLE_ENGINE_H

#include <vector>
#include <string>
#include "pokemon_data.h"

// Forward declarations
struct Pokemon;

// Enums for puzzle generation
enum class GridSize {
    GRID_2X2 = 2,
    GRID_3X3 = 3,
    GRID_4X4 = 4
};

enum class DifficultyLevel {
    DIFFICULTY_EASY = 0,
    DIFFICULTY_MEDIUM,
    DIFFICULTY_HARD
};

enum ConstraintType {
    CONSTRAINT_TYPE = 0,
    CONSTRAINT_REGION,
    CONSTRAINT_GENERATION,
    CONSTRAINT_EVOLUTION_STAGE,
    CONSTRAINT_SPECIAL,
    CONSTRAINT_MECHANICS
};

// Constraint structure for validation
struct Constraint {
    ConstraintType type;
    union {
        PokemonType typeValue;
        Region regionValue;
        EvolutionStage evolutionValue;
        int intValue;
    };
    char stringValue[64]; // For special categories and mechanics
    
    Constraint() : type(CONSTRAINT_TYPE), intValue(0) {
        stringValue[0] = '\0';
    }
};

// Puzzle constraints structure
struct PuzzleConstraints {
    std::vector<std::string> rows;
    std::vector<std::string> columns;
};

// Generated puzzle structure
struct GeneratedPuzzle {
    GridSize gridSize;
    DifficultyLevel difficulty;
    PuzzleConstraints constraints;
    
    // Optional pre-computed solution (for advanced features)
    std::vector<std::vector<int>> solution;
};

// Constraint validation engine
class ConstraintEngine {
public:
    // Main validation function
    static bool validateConstraint(const Pokemon* pokemon, const Constraint& constraint);
    
    // Helper validation functions
    static bool validateSpecialCategory(const Pokemon* pokemon, const char* category);
    static bool validateMechanics(const Pokemon* pokemon, const char* mechanic);
    
    // String to constraint conversion
    static Constraint stringToConstraint(const char* constraintStr);
    
    // Multi-constraint validation
    static bool validateMultipleConstraints(const Pokemon* pokemon, 
                                          const std::vector<Constraint>& constraints);
};

// Main puzzle generator class
class PuzzleGenerator {
private:
    bool initialized;
    
    // Constraint pools for different categories
    std::vector<std::string> typeConstraints;
    std::vector<std::string> generationConstraints;
    std::vector<std::string> regionConstraints;
    std::vector<std::string> evolutionConstraints;
    std::vector<std::string> specialConstraints;
    
    // Internal generation methods
    PuzzleConstraints generateConstraintsForDifficulty(int dimension, DifficultyLevel difficulty);
    bool quickValidatePuzzle(const PuzzleConstraints& constraints, int dimension);
    GeneratedPuzzle getFallbackPuzzle(GridSize gridSize, DifficultyLevel difficulty);
    
public:
    PuzzleGenerator();
    ~PuzzleGenerator() = default;
    
    // Initialization
    bool initialize();
    bool isInitialized() const { return initialized; }
    
    // Main puzzle generation
    GeneratedPuzzle generateRandomPuzzle(GridSize gridSize, 
                                       DifficultyLevel difficulty = DIFFICULTY_MEDIUM);
    
    // Utility functions
    std::vector<const Pokemon*> findValidPokemon(const Constraint& rowConstraint, 
                                                const Constraint& colConstraint);
    
    // Get constraint pools (for UI)
    const std::vector<std::string>& getTypeConstraints() const { return typeConstraints; }
    const std::vector<std::string>& getGenerationConstraints() const { return generationConstraints; }
    const std::vector<std::string>& getRegionConstraints() const { return regionConstraints; }
    const std::vector<std::string>& getEvolutionConstraints() const { return evolutionConstraints; }
    const std::vector<std::string>& getSpecialConstraints() const { return specialConstraints; }
};

// Conflict detection (for advanced puzzle generation)
bool hasConflictingConstraints(const std::vector<std::string>& rows, 
                              const std::vector<std::string>& columns);

// Utility functions
const char* difficultyToString(DifficultyLevel difficulty);
const char* gridSizeToString(GridSize gridSize);
DifficultyLevel stringToDifficulty(const char* difficultyStr);
GridSize stringToGridSize(const char* gridSizeStr);

#endif // PUZZLE_ENGINE_H
