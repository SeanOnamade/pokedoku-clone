#include <iostream>
#include <string>
#include <vector>
#include <algorithm>
#include <random>
#include <sstream>
#include <iomanip>
#include <cctype>
#include <ctime>
#include "pokemon_data.h"

class ConsolePokeDoku {
private:
    std::vector<std::vector<int>> grid;  // Pokemon IDs (-1 = empty)
    std::vector<std::string> rowConstraints;
    std::vector<std::string> columnConstraints;
    int gridSize;
    int selectedRow, selectedCol;
    int score;
    bool gameCompleted;
    
    // Random number generator
    std::mt19937 rng;
    
public:
    ConsolePokeDoku() : gridSize(3), selectedRow(0), selectedCol(0), score(0), gameCompleted(false) {
        rng.seed(std::time(nullptr));
        initializeGrid();
        generatePuzzle();
    }
    
    void initializeGrid() {
        grid.clear();
        grid.resize(gridSize, std::vector<int>(gridSize, -1));
    }
    
    void generatePuzzle() {
        std::cout << "🧩 Generating new puzzle..." << std::endl;
        
        // Simple but effective constraint generation
        std::vector<std::string> types = {"Fire", "Water", "Grass", "Electric", "Psychic", "Fighting", "Normal", "Flying"};
        std::vector<std::string> gens = {"Gen 1", "Gen 2", "Gen 3", "Gen 4", "Gen 5"};
        
        // Shuffle and select
        std::shuffle(types.begin(), types.end(), rng);
        std::shuffle(gens.begin(), gens.end(), rng);
        
        rowConstraints.clear();
        columnConstraints.clear();
        
        for (int i = 0; i < gridSize; i++) {
            rowConstraints.push_back(types[i % types.size()]);
            columnConstraints.push_back(gens[i % gens.size()]);
        }
        
        std::cout << "✅ Puzzle generated!" << std::endl;
    }
    
    void displayGrid() {
        std::cout << "\n🎮 POKÉDOKU ARCADE - Console Edition" << std::endl;
        std::cout << "====================================" << std::endl;
        
        // Column headers
        std::cout << "      ";
        for (int col = 0; col < gridSize; col++) {
            std::cout << std::setw(12) << columnConstraints[col];
        }
        std::cout << std::endl;
        
        // Separator
        std::cout << "      ";
        for (int col = 0; col < gridSize; col++) {
            std::cout << "────────────";
        }
        std::cout << std::endl;
        
        // Grid rows
        for (int row = 0; row < gridSize; row++) {
            // Row constraint
            std::cout << std::setw(5) << rowConstraints[row] << " │";
            
            // Grid cells
            for (int col = 0; col < gridSize; col++) {
                std::string cellContent;
                if (grid[row][col] == -1) {
                    cellContent = "?";
                } else {
                    cellContent = POKEMON_DATABASE[grid[row][col]].name;
                    if (cellContent.length() > 10) {
                        cellContent = cellContent.substr(0, 10);
                    }
                }
                
                // Highlight selected cell
                if (row == selectedRow && col == selectedCol) {
                    std::cout << " >" << std::setw(9) << cellContent << "<";
                } else {
                    std::cout << std::setw(11) << cellContent;
                }
                
                if (col < gridSize - 1) std::cout << " │";
            }
            std::cout << std::endl;
            
            // Row separator
            if (row < gridSize - 1) {
                std::cout << "      ";
                for (int col = 0; col < gridSize; col++) {
                    std::cout << "────────────";
                    if (col < gridSize - 1) std::cout << "┼";
                }
                std::cout << std::endl;
            }
        }
        
        std::cout << "\nSelected: [" << selectedRow + 1 << "," << selectedCol + 1 << "]" << std::endl;
        std::cout << "Constraints: " << rowConstraints[selectedRow] << " + " << columnConstraints[selectedCol] << std::endl;
    }
    
    std::vector<int> findValidPokemon(const std::string& rowConstraint, const std::string& colConstraint) {
        std::vector<int> validIds;
        
        for (int i = 0; i < POKEMON_COUNT; i++) {
            const Pokemon* p = &POKEMON_DATABASE[i];
            bool validRow = validateConstraint(p, rowConstraint);
            bool validCol = validateConstraint(p, colConstraint);
            
            if (validRow && validCol) {
                validIds.push_back(i);
            }
        }
        
        return validIds;
    }
    
    bool validateConstraint(const Pokemon* pokemon, const std::string& constraint) {
        std::string lower = constraint;
        std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
        
        // Debug: Print Pokemon data for first few checks
        static int debugCount = 0;
        if (debugCount < 3) {
            std::cout << "🔍 DEBUG: Checking " << pokemon->name 
                     << " (Type1:" << (int)pokemon->type1 
                     << ", Type2:" << (int)pokemon->type2 
                     << ", Gen:" << pokemon->generation 
                     << ") against '" << constraint << "'" << std::endl;
            debugCount++;
        }
        
        // Type constraints - check both type1 and type2
        if (lower == "fire") return pokemon->type1 == TYPE_FIRE || pokemon->type2 == TYPE_FIRE;
        if (lower == "water") return pokemon->type1 == TYPE_WATER || pokemon->type2 == TYPE_WATER;
        if (lower == "grass") return pokemon->type1 == TYPE_GRASS || pokemon->type2 == TYPE_GRASS;
        if (lower == "electric") return pokemon->type1 == TYPE_ELECTRIC || pokemon->type2 == TYPE_ELECTRIC;
        if (lower == "psychic") return pokemon->type1 == TYPE_PSYCHIC || pokemon->type2 == TYPE_PSYCHIC;
        if (lower == "fighting") return pokemon->type1 == TYPE_FIGHTING || pokemon->type2 == TYPE_FIGHTING;
        if (lower == "normal") return pokemon->type1 == TYPE_NORMAL || pokemon->type2 == TYPE_NORMAL;
        if (lower == "flying") return pokemon->type1 == TYPE_FLYING || pokemon->type2 == TYPE_FLYING;
        
        // Generation constraints
        if (lower == "gen 1") return pokemon->generation == 1;
        if (lower == "gen 2") return pokemon->generation == 2;
        if (lower == "gen 3") return pokemon->generation == 3;
        if (lower == "gen 4") return pokemon->generation == 4;
        if (lower == "gen 5") return pokemon->generation == 5;
        
        return false;
    }
    
    std::vector<std::string> searchPokemon(const std::string& query) {
        std::vector<std::string> matches;
        std::string lowerQuery = query;
        std::transform(lowerQuery.begin(), lowerQuery.end(), lowerQuery.begin(), ::tolower);
        
        for (int i = 0; i < POKEMON_COUNT; i++) {
            std::string name = POKEMON_DATABASE[i].name;
            std::string lowerName = name;
            std::transform(lowerName.begin(), lowerName.end(), lowerName.begin(), ::tolower);
            
            if (lowerName.find(lowerQuery) == 0) {  // Starts with query
                matches.push_back(name);
                if (matches.size() >= 10) break;
            }
        }
        
        return matches;
    }
    
    int findPokemonByName(const std::string& name) {
        std::string lowerName = name;
        std::transform(lowerName.begin(), lowerName.end(), lowerName.begin(), ::tolower);
        
        for (int i = 0; i < POKEMON_COUNT; i++) {
            std::string pokemonName = POKEMON_DATABASE[i].name;
            std::transform(pokemonName.begin(), pokemonName.end(), pokemonName.begin(), ::tolower);
            
            if (pokemonName == lowerName) {
                return i;
            }
        }
        
        return -1;
    }
    
    bool placePokemon(const std::string& pokemonName) {
        int pokemonId = findPokemonByName(pokemonName);
        if (pokemonId == -1) {
            std::cout << "❌ Pokemon not found: " << pokemonName << std::endl;
            return false;
        }
        
        // Validate constraints
        const Pokemon* pokemon = &POKEMON_DATABASE[pokemonId];
        bool validRow = validateConstraint(pokemon, rowConstraints[selectedRow]);
        bool validCol = validateConstraint(pokemon, columnConstraints[selectedCol]);
        
        if (!validRow || !validCol) {
            std::cout << "❌ " << pokemonName << " doesn't match constraints!" << std::endl;
            std::cout << "   Needs: " << rowConstraints[selectedRow] << " + " << columnConstraints[selectedCol] << std::endl;
            return false;
        }
        
        // Place Pokemon
        grid[selectedRow][selectedCol] = pokemonId;
        std::cout << "✅ " << pokemonName << " placed successfully!" << std::endl;
        
        checkWin();
        return true;
    }
    
    void checkWin() {
        bool allFilled = true;
        for (int row = 0; row < gridSize; row++) {
            for (int col = 0; col < gridSize; col++) {
                if (grid[row][col] == -1) {
                    allFilled = false;
                    break;
                }
            }
        }
        
        if (allFilled) {
            gameCompleted = true;
            std::cout << "\n🎉 PUZZLE COMPLETED! 🎉" << std::endl;
            std::cout << "🏆 Your score: " << score << std::endl;
        }
    }
    
    void showHelp() {
        std::cout << "\n🕹️ CONTROLS:" << std::endl;
        std::cout << "w/s - Move up/down" << std::endl;
        std::cout << "a/d - Move left/right" << std::endl;
        std::cout << "p [name] - Place Pokemon" << std::endl;
        std::cout << "f [query] - Find/search Pokemon" << std::endl;
        std::cout << "t [name] - Test Pokemon data" << std::endl;
        std::cout << "h - Show valid Pokemon for current cell" << std::endl;
        std::cout << "n - New puzzle" << std::endl;
        std::cout << "q - Quit" << std::endl;
    }
    
    void showValidPokemon() {
        auto validIds = findValidPokemon(rowConstraints[selectedRow], columnConstraints[selectedCol]);
        
        std::cout << "\n🎯 Valid Pokemon for [" << selectedRow + 1 << "," << selectedCol + 1 << "]:" << std::endl;
        std::cout << "Constraints: " << rowConstraints[selectedRow] << " + " << columnConstraints[selectedCol] << std::endl;
        
        // Debug: Show a few Pokemon and their data
        std::cout << "🔍 DEBUG: Checking first 3 Pokemon in database:" << std::endl;
        for (int i = 0; i < std::min(3, POKEMON_COUNT); i++) {
            const Pokemon* p = &POKEMON_DATABASE[i];
            std::cout << "   " << p->name << " - Type1:" << typeToString(p->type1) 
                     << ", Type2:" << typeToString(p->type2) 
                     << ", Gen:" << p->generation << std::endl;
        }
        
        if (validIds.empty()) {
            std::cout << "❌ No valid Pokemon found!" << std::endl;
            std::cout << "🔍 This suggests a validation logic bug - will be fixed!" << std::endl;
        } else {
            std::cout << "✅ " << validIds.size() << " valid Pokemon:" << std::endl;
            for (int i = 0; i < std::min(10, static_cast<int>(validIds.size())); i++) {
                const Pokemon* p = &POKEMON_DATABASE[validIds[i]];
                std::cout << "   " << (i+1) << ". " << p->name 
                         << " (" << typeToString(p->type1);
                if (p->type2 != TYPE_NORMAL) {
                    std::cout << "/" << typeToString(p->type2);
                }
                std::cout << ", Gen " << p->generation << ")" << std::endl;
            }
            if (validIds.size() > 10) {
                std::cout << "   ... and " << (validIds.size() - 10) << " more!" << std::endl;
            }
        }
    }
    
    void run() {
        std::cout << "🎮 POKÉDOKU ARCADE - Console Edition" << std::endl;
        std::cout << "====================================" << std::endl;
        std::cout << "📊 Pokemon Database: " << POKEMON_COUNT << " Pokemon loaded" << std::endl;
        std::cout << "🎯 Your web app is now an arcade game!" << std::endl;
        
        showHelp();
        
        std::string input;
        while (!gameCompleted) {
            displayGrid();
            
            std::cout << "\n> ";
            std::getline(std::cin, input);
            
            if (input.empty()) continue;
            
            char command = input[0];
            std::string args = input.length() > 2 ? input.substr(2) : "";
            
            switch (command) {
                case 'w':
                    selectedRow = std::max(0, selectedRow - 1);
                    break;
                case 's':
                    selectedRow = std::min(gridSize - 1, selectedRow + 1);
                    break;
                case 'f':
                    if (!args.empty()) {
                        auto matches = searchPokemon(args);
                        if (!matches.empty()) {
                            std::cout << "🔍 Pokemon matches for '" << args << "':" << std::endl;
                            for (int i = 0; i < std::min(5, static_cast<int>(matches.size())); i++) {
                                std::cout << "   " << (i+1) << ". " << matches[i] << std::endl;
                            }
                            std::cout << "Use 'p [name]' to place a Pokemon" << std::endl;
                        } else {
                            std::cout << "❌ No Pokemon found matching '" << args << "'" << std::endl;
                        }
                    } else {
                        std::cout << "Usage: f [pokemon name]" << std::endl;
                    }
                    break;
                case 'a':
                    selectedCol = std::max(0, selectedCol - 1);
                    break;
                case 'd':
                    selectedCol = std::min(gridSize - 1, selectedCol + 1);
                    break;
                case 'p':
                    if (!args.empty()) {
                        placePokemon(args);
                    } else {
                        std::cout << "Usage: p [pokemon name]" << std::endl;
                    }
                    break;
                case 'h':
                    showValidPokemon();
                    break;
                case 'n':
                    initializeGrid();
                    generatePuzzle();
                    gameCompleted = false;
                    score = 0;
                    std::cout << "🔄 New puzzle generated!" << std::endl;
                    break;
                case 'q':
                    std::cout << "👋 Thanks for playing Pokédoku Arcade!" << std::endl;
                    return;
                case '?':
                    showHelp();
                    break;
                case 't':
                    // Test command - show specific Pokemon data
                    if (!args.empty()) {
                        int pokemonId = findPokemonByName(args);
                        if (pokemonId >= 0) {
                            const Pokemon* p = &POKEMON_DATABASE[pokemonId];
                            std::cout << "🔍 " << p->name << " data:" << std::endl;
                            std::cout << "   Type1: " << typeToString(p->type1) << " (" << (int)p->type1 << ")" << std::endl;
                            std::cout << "   Type2: " << typeToString(p->type2) << " (" << (int)p->type2 << ")" << std::endl;
                            std::cout << "   Generation: " << p->generation << std::endl;
                            std::cout << "   Region: " << regionToString(p->region) << std::endl;
                        } else {
                            std::cout << "❌ Pokemon not found: " << args << std::endl;
                        }
                    } else {
                        std::cout << "Usage: t [pokemon name] - Test Pokemon data" << std::endl;
                    }
                    break;
                default:
                    // Try to search Pokemon
                    auto matches = searchPokemon(input);
                    if (!matches.empty()) {
                        std::cout << "🔍 Pokemon matches for '" << input << "':" << std::endl;
                        for (int i = 0; i < std::min(5, static_cast<int>(matches.size())); i++) {
                            std::cout << "   " << (i+1) << ". " << matches[i] << std::endl;
                        }
                        std::cout << "Use 'p [name]' to place a Pokemon" << std::endl;
                    } else {
                        std::cout << "❓ Unknown command. Type '?' for help" << std::endl;
                    }
                    break;
            }
        }
        
        std::cout << "\n🎉 Congratulations! Puzzle completed!" << std::endl;
        std::cout << "🎮 Your Pokédoku web app is now a working arcade game!" << std::endl;
    }
};

int main() {
    ConsolePokeDoku game;
    game.run();
    return 0;
}
