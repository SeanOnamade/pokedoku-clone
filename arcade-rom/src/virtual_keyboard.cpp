#include "virtual_keyboard.h"
#include "pokemon_data.h"
#include <algorithm>
#include <cctype>

VirtualKeyboard::VirtualKeyboard(SDL_Renderer* renderer) 
    : renderer(renderer)
    , active(false)
    , selectedRow(0)
    , selectedCol(0)
    , keyboardX(50)
    , keyboardY(300)
    , keyWidth(35)
    , keyHeight(35)
    , keySpacing(5) {
    
    initializeLayout();
}

void VirtualKeyboard::initializeLayout() {
    // QWERTY layout optimized for Pokemon names
    keyLayout = {
        {'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'},
        {'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ' '},  // Space at end
        {'Z', 'X', 'C', 'V', 'B', 'N', 'M', '<', '>', '!'}   // < = Backspace, > = Enter, ! = Clear
    };
}

void VirtualKeyboard::show() {
    active = true;
    selectedRow = 0;
    selectedCol = 0;
}

void VirtualKeyboard::hide() {
    active = false;
}

void VirtualKeyboard::handleMovement(int deltaX, int deltaY) {
    if (!active) return;
    
    selectedCol += deltaX;
    selectedRow += deltaY;
    
    // Wrap around boundaries
    if (selectedRow < 0) selectedRow = keyLayout.size() - 1;
    if (selectedRow >= static_cast<int>(keyLayout.size())) selectedRow = 0;
    
    if (selectedCol < 0) selectedCol = keyLayout[selectedRow].size() - 1;
    if (selectedCol >= static_cast<int>(keyLayout[selectedRow].size())) selectedCol = 0;
}

void VirtualKeyboard::handleSelect() {
    if (!active) return;
    
    char key = getCurrentKey();
    
    if (isSpecialKey(key)) {
        handleSpecialKey(key);
    } else {
        // Add regular character
        if (currentInput.length() < 20) {  // Limit input length
            currentInput += key;
        }
    }
}

void VirtualKeyboard::handleBackspace() {
    if (!currentInput.empty()) {
        currentInput.pop_back();
    }
}

void VirtualKeyboard::handleClear() {
    currentInput.clear();
}

char VirtualKeyboard::getCurrentKey() const {
    if (selectedRow >= 0 && selectedRow < static_cast<int>(keyLayout.size()) &&
        selectedCol >= 0 && selectedCol < static_cast<int>(keyLayout[selectedRow].size())) {
        return keyLayout[selectedRow][selectedCol];
    }
    return ' ';
}

bool VirtualKeyboard::isSpecialKey(char key) const {
    return key == '<' || key == '>' || key == '!';
}

void VirtualKeyboard::handleSpecialKey(char key) {
    switch (key) {
        case '<':  // Backspace
            handleBackspace();
            break;
        case '>':  // Enter/Confirm
            // Could trigger Pokemon search here
            break;
        case '!':  // Clear
            handleClear();
            break;
    }
}

void VirtualKeyboard::render() {
    if (!active) return;
    
    // Render keyboard background
    SDL_Rect bgRect = {
        keyboardX - 10, 
        keyboardY - 50, 
        static_cast<int>(keyLayout[0].size()) * (keyWidth + keySpacing) + 20,
        static_cast<int>(keyLayout.size()) * (keyHeight + keySpacing) + 100
    };
    
    SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_BLEND);
    SDL_SetRenderDrawColor(renderer, bgColor.r, bgColor.g, bgColor.b, bgColor.a);
    SDL_RenderFillRect(renderer, &bgRect);
    SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_NONE);
    
    // Render input field
    renderInputField();
    
    // Render keyboard keys
    for (int row = 0; row < static_cast<int>(keyLayout.size()); row++) {
        for (int col = 0; col < static_cast<int>(keyLayout[row].size()); col++) {
            int x = keyboardX + col * (keyWidth + keySpacing);
            int y = keyboardY + row * (keyHeight + keySpacing);
            
            bool selected = (row == selectedRow && col == selectedCol);
            renderKey(keyLayout[row][col], x, y, selected);
        }
    }
    
    // Render auto-complete suggestions
    renderAutoComplete();
}

void VirtualKeyboard::renderKey(char key, int x, int y, bool selected) {
    // Key background
    SDL_Color color = selected ? selectedKeyColor : keyColor;
    SDL_SetRenderDrawColor(renderer, color.r, color.g, color.b, color.a);
    
    SDL_Rect keyRect = {x, y, keyWidth, keyHeight};
    SDL_RenderFillRect(renderer, &keyRect);
    
    // Key border
    SDL_SetRenderDrawColor(renderer, 200, 200, 200, 255);
    SDL_RenderDrawRect(renderer, &keyRect);
    
    // Key text (simplified - would use TTF in full implementation)
    // For now, just render a colored square to represent the key
    if (selected) {
        SDL_SetRenderDrawColor(renderer, 255, 255, 0, 255); // Yellow for selected
        SDL_Rect innerRect = {x + 5, y + 5, keyWidth - 10, keyHeight - 10};
        SDL_RenderFillRect(renderer, &innerRect);
    }
}

void VirtualKeyboard::renderInputField() {
    // Input field background
    SDL_Rect inputRect = {keyboardX, keyboardY - 40, 300, 30};
    SDL_SetRenderDrawColor(renderer, 60, 60, 100, 255);
    SDL_RenderFillRect(renderer, &inputRect);
    
    // Input field border
    SDL_SetRenderDrawColor(renderer, 150, 150, 200, 255);
    SDL_RenderDrawRect(renderer, &inputRect);
    
    // Input text would be rendered here with TTF
    // For now, show input length as visual feedback
    if (!currentInput.empty()) {
        SDL_SetRenderDrawColor(renderer, 0, 255, 0, 255);
        SDL_Rect textRect = {inputRect.x + 5, inputRect.y + 5, static_cast<int>(currentInput.length()) * 8, 20};
        SDL_RenderFillRect(renderer, &textRect);
    }
}

void VirtualKeyboard::renderAutoComplete() {
    // Auto-complete suggestions would be rendered here
    // Show matching Pokemon names as you type
    auto suggestions = getAutoCompleteOptions();
    
    int startY = keyboardY + static_cast<int>(keyLayout.size()) * (keyHeight + keySpacing) + 20;
    
    for (int i = 0; i < std::min(5, static_cast<int>(suggestions.size())); i++) {
        SDL_Rect suggestionRect = {keyboardX, startY + i * 25, 200, 20};
        SDL_SetRenderDrawColor(renderer, 100, 100, 140, 255);
        SDL_RenderFillRect(renderer, &suggestionRect);
        
        // Suggestion text would be rendered here
    }
}

std::vector<std::string> VirtualKeyboard::searchPokemon(const std::string& query) {
    std::vector<std::string> matches;
    
    if (query.empty()) return matches;
    
    std::string lowerQuery = query;
    std::transform(lowerQuery.begin(), lowerQuery.end(), lowerQuery.begin(), ::tolower);
    
    // Search through Pokemon database
    for (int i = 0; i < POKEMON_COUNT; i++) {
        std::string pokemonName = POKEMON_DATABASE[i].name;
        std::transform(pokemonName.begin(), pokemonName.end(), pokemonName.begin(), ::tolower);
        
        if (pokemonName.find(lowerQuery) == 0) {  // Starts with query
            matches.push_back(POKEMON_DATABASE[i].name);
            if (matches.size() >= 10) break;  // Limit suggestions
        }
    }
    
    return matches;
}

std::vector<std::string> VirtualKeyboard::getAutoCompleteOptions() const {
    return searchPokemon(currentInput);
}

bool VirtualKeyboard::isValidPokemonName(const std::string& name) {
    std::string lowerName = name;
    std::transform(lowerName.begin(), lowerName.end(), lowerName.begin(), ::tolower);
    
    for (int i = 0; i < POKEMON_COUNT; i++) {
        std::string pokemonName = POKEMON_DATABASE[i].name;
        std::transform(pokemonName.begin(), pokemonName.end(), pokemonName.begin(), ::tolower);
        
        if (pokemonName == lowerName) {
            return true;
        }
    }
    
    return false;
}
