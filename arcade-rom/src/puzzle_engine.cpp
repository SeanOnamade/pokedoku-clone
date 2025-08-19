#include "puzzle_engine.h"
#include "pokemon_data.h"
#include "common.h"
#include <algorithm>
#include <random>
#include <iostream>
#include <cstring>

// Constraint validation implementation
bool ConstraintEngine::validateConstraint(const Pokemon* pokemon, const Constraint& constraint) {
    switch (constraint.type) {
        case CONSTRAINT_TYPE:
            return pokemon->type1 == constraint.typeValue || 
                   pokemon->type2 == constraint.typeValue;
        
        case CONSTRAINT_REGION:
            return pokemon->region == constraint.regionValue;
        
        case CONSTRAINT_GENERATION:
            return pokemon->generation == constraint.intValue;
        
        case CONSTRAINT_EVOLUTION_STAGE:
            return pokemon->evolutionStage == constraint.evolutionValue;
        
        case CONSTRAINT_SPECIAL:
            return validateSpecialCategory(pokemon, constraint.stringValue);
        
        case CONSTRAINT_MECHANICS:
            return validateMechanics(pokemon, constraint.stringValue);
        
        default:
            return false;
    }
}

bool ConstraintEngine::validateSpecialCategory(const Pokemon* pokemon, const char* category) {
    if (strcmp(category, "legendary") == 0) {
        return pokemon->isLegendary;
    }
    if (strcmp(category, "mythical") == 0) {
        return pokemon->isMythical;
    }
    if (strcmp(category, "starter") == 0) {
        return pokemon->isStarter;
    }
    if (strcmp(category, "fossil") == 0) {
        return pokemon->isFossil;
    }
    if (strcmp(category, "ultra-beast") == 0) {
        return pokemon->isUltraBeast;
    }
    if (strcmp(category, "pseudo-legendary") == 0) {
        return pokemon->isPseudoLegendary;
    }
    return false;
}

bool ConstraintEngine::validateMechanics(const Pokemon* pokemon, const char* mechanic) {
    if (strcmp(mechanic, "two types") == 0) {
        return pokemon->type2 != TYPE_NORMAL; // TYPE_NORMAL means no second type
    }
    if (strcmp(mechanic, "single type") == 0) {
        return pokemon->type2 == TYPE_NORMAL; // Only has first type
    }
    return false;
}

Constraint ConstraintEngine::stringToConstraint(const char* constraintStr) {
    Constraint constraint;
    std::string lower = constraintStr;
    std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
    
    // Pokemon types
    const char* types[] = {
        "normal", "fire", "water", "electric", "grass", "ice", "fighting",
        "poison", "ground", "flying", "psychic", "bug", "rock", "ghost",
        "dragon", "dark", "steel", "fairy"
    };
    
    for (int i = 0; i < 18; i++) {
        if (lower == types[i]) {
            constraint.type = CONSTRAINT_TYPE;
            constraint.typeValue = static_cast<PokemonType>(i);
            return constraint;
        }
    }
    
    // Regions
    const char* regions[] = {
        "kanto", "johto", "hoenn", "sinnoh", "unova", 
        "kalos", "alola", "galar", "paldea", "hisui"
    };
    
    for (int i = 0; i < 10; i++) {
        if (lower == regions[i]) {
            constraint.type = CONSTRAINT_REGION;
            constraint.regionValue = static_cast<Region>(i);
            return constraint;
        }
    }
    
    // Generations
    if (lower.find("gen ") == 0 && lower.length() >= 5) {
        int gen = lower[4] - '0'; // Extract number from "gen X"
        if (gen >= 1 && gen <= 9) {
            constraint.type = CONSTRAINT_GENERATION;
            constraint.intValue = gen;
            return constraint;
        }
    }
    
    // Evolution stages
    if (lower == "basic") {
        constraint.type = CONSTRAINT_EVOLUTION_STAGE;
        constraint.evolutionValue = STAGE_BASIC;
        return constraint;
    }
    if (lower == "first") {
        constraint.type = CONSTRAINT_EVOLUTION_STAGE;
        constraint.evolutionValue = STAGE_FIRST;
        return constraint;
    }
    if (lower == "second") {
        constraint.type = CONSTRAINT_EVOLUTION_STAGE;
        constraint.evolutionValue = STAGE_SECOND;
        return constraint;
    }
    if (lower == "final") {
        constraint.type = CONSTRAINT_EVOLUTION_STAGE;
        constraint.evolutionValue = STAGE_FINAL;
        return constraint;
    }
    
    // Special categories
    const char* specials[] = {
        "legendary", "mythical", "starter", "fossil", "ultra-beast", "pseudo-legendary"
    };
    
    for (const char* special : specials) {
        if (lower.find(special) != std::string::npos) {
            constraint.type = CONSTRAINT_SPECIAL;
            strncpy(constraint.stringValue, special, sizeof(constraint.stringValue) - 1);
            constraint.stringValue[sizeof(constraint.stringValue) - 1] = '\0';
            return constraint;
        }
    }
    
    // Mechanics
    if (lower.find("two types") != std::string::npos) {
        constraint.type = CONSTRAINT_MECHANICS;
        strcpy(constraint.stringValue, "two types");
        return constraint;
    }
    if (lower.find("single type") != std::string::npos) {
        constraint.type = CONSTRAINT_MECHANICS;
        strcpy(constraint.stringValue, "single type");
        return constraint;
    }
    
    // Default - treat as special category
    constraint.type = CONSTRAINT_SPECIAL;
    strncpy(constraint.stringValue, constraintStr, sizeof(constraint.stringValue) - 1);
    constraint.stringValue[sizeof(constraint.stringValue) - 1] = '\0';
    return constraint;
}

// Puzzle Generator Implementation
PuzzleGenerator::PuzzleGenerator() : initialized(false) {
    // Initialize constraint pools
    typeConstraints = {
        "Fire", "Water", "Grass", "Electric", "Normal", "Flying", "Psychic", "Fighting",
        "Poison", "Ground", "Rock", "Bug", "Ghost", "Steel", "Ice", "Dragon", "Dark", "Fairy"
    };
    
    generationConstraints = {
        "Gen 1", "Gen 2", "Gen 3", "Gen 4", "Gen 5", "Gen 6", "Gen 7", "Gen 8", "Gen 9"
    };
    
    regionConstraints = {
        "Kanto", "Johto", "Hoenn", "Sinnoh", "Unova", "Kalos", "Alola", "Galar", "Paldea"
    };
    
    evolutionConstraints = {
        "Basic", "First", "Second", "Final"
    };
    
    specialConstraints = {
        "Legendary", "Mythical", "Starter", "Fossil", "Ultra-Beast", "Pseudo-Legendary"
    };
}

bool PuzzleGenerator::initialize() {
    if (initialized) return true;
    
    std::cout << "🎮 Initializing Puzzle Generator with " << POKEMON_COUNT << " Pokemon..." << std::endl;
    
    // Pokemon database is statically compiled in, so always available
    initialized = true;
    
    std::cout << "✅ Puzzle Generator initialized successfully!" << std::endl;
    return true;
}

GeneratedPuzzle PuzzleGenerator::generateRandomPuzzle(GridSize gridSize, DifficultyLevel difficulty) {
    if (!initialized) {
        initialize();
    }
    
    int dimension = static_cast<int>(gridSize);
    int maxAttempts = 50;
    
    for (int attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            // Generate constraints for this difficulty level
            auto constraints = generateConstraintsForDifficulty(dimension, difficulty);
            
            // Quick validation - check if puzzle is solvable
            if (quickValidatePuzzle(constraints, dimension)) {
                GeneratedPuzzle puzzle;
                puzzle.gridSize = gridSize;
                puzzle.difficulty = difficulty;
                puzzle.constraints = constraints;
                
                std::cout << "✅ Generated valid puzzle in " << attempt << " attempts" << std::endl;
                return puzzle;
            }
        } catch (const std::exception& e) {
            std::cout << "⚠️ Attempt " << attempt << " failed: " << e.what() << std::endl;
        }
    }
    
    // Fallback to guaranteed solvable puzzle
    std::cout << "⚠️ Using fallback puzzle after " << maxAttempts << " attempts" << std::endl;
    return getFallbackPuzzle(gridSize, difficulty);
}

PuzzleConstraints PuzzleGenerator::generateConstraintsForDifficulty(int dimension, DifficultyLevel difficulty) {
    std::vector<std::string> availableConstraints;
    
    switch (difficulty) {
        case DifficultyLevel::DIFFICULTY_EASY:
            // Easy: Only types and evolution stages
            availableConstraints.insert(availableConstraints.end(), 
                typeConstraints.begin(), typeConstraints.end());
            availableConstraints.insert(availableConstraints.end(),
                evolutionConstraints.begin(), evolutionConstraints.end());
            break;
            
        case DifficultyLevel::DIFFICULTY_MEDIUM:
            // Medium: Types, evolution stages, regions, generations, basic specials
            availableConstraints.insert(availableConstraints.end(),
                typeConstraints.begin(), typeConstraints.end());
            availableConstraints.insert(availableConstraints.end(),
                evolutionConstraints.begin(), evolutionConstraints.end());
            availableConstraints.insert(availableConstraints.end(),
                regionConstraints.begin(), regionConstraints.end());
            availableConstraints.insert(availableConstraints.end(),
                generationConstraints.begin(), generationConstraints.end());
            availableConstraints.push_back("Legendary");
            availableConstraints.push_back("Mythical");
            break;
            
        case DifficultyLevel::DIFFICULTY_HARD:
            // Hard: Everything
            availableConstraints.insert(availableConstraints.end(),
                typeConstraints.begin(), typeConstraints.end());
            availableConstraints.insert(availableConstraints.end(),
                evolutionConstraints.begin(), evolutionConstraints.end());
            availableConstraints.insert(availableConstraints.end(),
                regionConstraints.begin(), regionConstraints.end());
            availableConstraints.insert(availableConstraints.end(),
                generationConstraints.begin(), generationConstraints.end());
            availableConstraints.insert(availableConstraints.end(),
                specialConstraints.begin(), specialConstraints.end());
            break;
    }
    
    if (availableConstraints.size() < static_cast<size_t>(dimension * 2)) {
        throw std::runtime_error("Not enough constraints for difficulty level");
    }
    
    // Shuffle and select constraints
    std::random_device rd;
    std::mt19937 gen(rd());
    std::shuffle(availableConstraints.begin(), availableConstraints.end(), gen);
    
    PuzzleConstraints constraints;
    for (int i = 0; i < dimension; i++) {
        constraints.rows.push_back(availableConstraints[i]);
        constraints.columns.push_back(availableConstraints[i + dimension]);
    }
    
    return constraints;
}

bool PuzzleGenerator::quickValidatePuzzle(const PuzzleConstraints& constraints, int dimension) {
    // Check each cell to ensure at least one valid Pokemon exists
    for (int row = 0; row < dimension; row++) {
        for (int col = 0; col < dimension; col++) {
            const std::string& rowConstraintStr = constraints.rows[row];
            const std::string& colConstraintStr = constraints.columns[col];
            
            Constraint rowConstraint = ConstraintEngine::stringToConstraint(rowConstraintStr.c_str());
            Constraint colConstraint = ConstraintEngine::stringToConstraint(colConstraintStr.c_str());
            
            int validCount = 0;
            for (int i = 0; i < POKEMON_COUNT; i++) {
                const Pokemon* pokemon = &POKEMON_DATABASE[i];
                
                if (ConstraintEngine::validateConstraint(pokemon, rowConstraint) &&
                    ConstraintEngine::validateConstraint(pokemon, colConstraint)) {
                    validCount++;
                }
            }
            
            if (validCount == 0) {
                std::cout << "❌ No valid Pokemon for cell [" << row << "," << col 
                         << "] with constraints: \"" << rowConstraintStr 
                         << "\" + \"" << colConstraintStr << "\"" << std::endl;
                return false;
            }
            
            // Debug output for first cell
            if (row == 0 && col == 0) {
                std::cout << "✅ Cell [0,0]: " << validCount << " valid Pokemon for \"" 
                         << rowConstraintStr << "\" + \"" << colConstraintStr << "\"" << std::endl;
            }
        }
    }
    
    return true;
}

GeneratedPuzzle PuzzleGenerator::getFallbackPuzzle(GridSize gridSize, DifficultyLevel difficulty) {
    GeneratedPuzzle puzzle;
    puzzle.gridSize = gridSize;
    puzzle.difficulty = difficulty;
    
    // Known good constraint combinations
    switch (gridSize) {
        case GridSize::GRID_2X2:
            puzzle.constraints.rows = {"Fire", "Water"};
            puzzle.constraints.columns = {"Gen 1", "Gen 2"};
            break;
        case GridSize::GRID_3X3:
            puzzle.constraints.rows = {"Fire", "Water", "Grass"};
            puzzle.constraints.columns = {"Gen 1", "Gen 2", "Gen 3"};
            break;
        case GridSize::GRID_4X4:
            puzzle.constraints.rows = {"Fire", "Water", "Grass", "Electric"};
            puzzle.constraints.columns = {"Gen 1", "Gen 2", "Gen 3", "Gen 4"};
            break;
    }
    
    return puzzle;
}

std::vector<const Pokemon*> PuzzleGenerator::findValidPokemon(const Constraint& rowConstraint, 
                                                              const Constraint& colConstraint) {
    std::vector<const Pokemon*> validPokemon;
    
    for (int i = 0; i < POKEMON_COUNT; i++) {
        const Pokemon* pokemon = &POKEMON_DATABASE[i];
        
        if (ConstraintEngine::validateConstraint(pokemon, rowConstraint) &&
            ConstraintEngine::validateConstraint(pokemon, colConstraint)) {
            validPokemon.push_back(pokemon);
        }
    }
    
    return validPokemon;
}

// Utility functions
const char* difficultyToString(DifficultyLevel difficulty) {
    switch (difficulty) {
        case DifficultyLevel::DIFFICULTY_EASY: return "Easy";
        case DifficultyLevel::DIFFICULTY_MEDIUM: return "Medium";
        case DifficultyLevel::DIFFICULTY_HARD: return "Hard";
        default: return "Unknown";
    }
}

const char* gridSizeToString(GridSize gridSize) {
    switch (gridSize) {
        case GridSize::GRID_2X2: return "2x2";
        case GridSize::GRID_3X3: return "3x3";
        case GridSize::GRID_4X4: return "4x4";
        default: return "Unknown";
    }
}

DifficultyLevel stringToDifficulty(const char* difficultyStr) {
    std::string str = difficultyStr;
    std::transform(str.begin(), str.end(), str.begin(), ::tolower);
    
    if (str == "easy") return DifficultyLevel::DIFFICULTY_EASY;
    if (str == "hard") return DifficultyLevel::DIFFICULTY_HARD;
    return DifficultyLevel::DIFFICULTY_MEDIUM; // Default
}

GridSize stringToGridSize(const char* gridSizeStr) {
    std::string str = gridSizeStr;
    
    if (str == "2x2") return GridSize::GRID_2X2;
    if (str == "4x4") return GridSize::GRID_4X4;
    return GridSize::GRID_3X3; // Default
}

bool hasConflictingConstraints(const std::vector<std::string>& rows, 
                              const std::vector<std::string>& columns) {
    // Simple conflict detection - could be expanded
    // For now, just check for obvious conflicts
    
    // Check if same constraint appears in both rows and columns
    for (const auto& row : rows) {
        for (const auto& col : columns) {
            if (row == col) {
                // Same constraint in row and column might create impossible cells
                return true;
            }
        }
    }
    
    return false;
}
