#include <iostream>
#include <string>
#include <vector>
#include "pokemon_data.h"

// Ultra-simple Pokédoku that WILL compile
int main() {
    std::cout << "🎮 POKÉDOKU ARCADE - Simple Edition" << std::endl;
    std::cout << "===================================" << std::endl;
    std::cout << "📊 Pokemon Database: " << POKEMON_COUNT << " Pokemon loaded" << std::endl;
    
    // Show first few Pokemon to prove database works
    std::cout << "\n📋 First 5 Pokemon:" << std::endl;
    for (int i = 0; i < 5 && i < POKEMON_COUNT; i++) {
        const Pokemon* p = &POKEMON_DATABASE[i];
        std::cout << "   " << (i+1) << ". " << p->name 
                 << " (" << typeToString(p->type1) << ", Gen " << p->generation << ")" << std::endl;
    }
    
    // Simple interactive loop
    std::string input;
    while (true) {
        std::cout << "\n🎯 Commands:" << std::endl;
        std::cout << "test [name] - Show Pokemon data" << std::endl;
        std::cout << "find [name] - Search Pokemon" << std::endl;
        std::cout << "quit - Exit game" << std::endl;
        std::cout << "\n> ";
        
        std::getline(std::cin, input);
        
        if (input == "quit") {
            std::cout << "👋 Thanks for playing!" << std::endl;
            break;
        }
        
        if (input.substr(0, 5) == "test ") {
            std::string pokemonName = input.substr(5);
            
            // Find Pokemon
            int found = -1;
            for (int i = 0; i < POKEMON_COUNT; i++) {
                std::string name = POKEMON_DATABASE[i].name;
                std::transform(name.begin(), name.end(), name.begin(), ::tolower);
                std::transform(pokemonName.begin(), pokemonName.end(), pokemonName.begin(), ::tolower);
                
                if (name == pokemonName) {
                    found = i;
                    break;
                }
            }
            
            if (found >= 0) {
                const Pokemon* p = &POKEMON_DATABASE[found];
                std::cout << "✅ " << p->name << " found!" << std::endl;
                std::cout << "   Type1: " << typeToString(p->type1) << std::endl;
                std::cout << "   Type2: " << typeToString(p->type2) << std::endl;
                std::cout << "   Generation: " << p->generation << std::endl;
            } else {
                std::cout << "❌ Pokemon not found: " << pokemonName << std::endl;
            }
        }
        else if (input.substr(0, 5) == "find ") {
            std::string query = input.substr(5);
            std::transform(query.begin(), query.end(), query.begin(), ::tolower);
            
            std::cout << "🔍 Pokemon matching '" << query << "':" << std::endl;
            int count = 0;
            for (int i = 0; i < POKEMON_COUNT && count < 10; i++) {
                std::string name = POKEMON_DATABASE[i].name;
                std::transform(name.begin(), name.end(), name.begin(), ::tolower);
                
                if (name.find(query) == 0) {
                    std::cout << "   " << (++count) << ". " << POKEMON_DATABASE[i].name << std::endl;
                }
            }
            if (count == 0) {
                std::cout << "   No matches found" << std::endl;
            }
        }
        else {
            std::cout << "❓ Unknown command. Try 'test blaziken' or 'find char'" << std::endl;
        }
    }
    
    return 0;
}
