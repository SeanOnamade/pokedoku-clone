#ifndef VIRTUAL_KEYBOARD_H
#define VIRTUAL_KEYBOARD_H

#include <SDL2/SDL.h>
#include <string>
#include <vector>

// Virtual keyboard for arcade Pokemon name input
class VirtualKeyboard {
private:
    SDL_Renderer* renderer;
    bool active;
    std::string currentInput;
    int selectedRow;
    int selectedCol;
    
    // Keyboard layout (QWERTY-style for Pokemon names)
    std::vector<std::vector<char>> keyLayout;
    
    // Visual properties
    int keyboardX, keyboardY;
    int keyWidth, keyHeight;
    int keySpacing;
    
    // Colors
    SDL_Color bgColor = {40, 40, 60, 200};
    SDL_Color keyColor = {80, 80, 120, 255};
    SDL_Color selectedKeyColor = {120, 120, 180, 255};
    SDL_Color textColor = {255, 255, 255, 255};
    
public:
    VirtualKeyboard(SDL_Renderer* renderer);
    ~VirtualKeyboard() = default;
    
    // Keyboard management
    void show();
    void hide();
    bool isActive() const { return active; }
    
    // Input handling
    void handleMovement(int deltaX, int deltaY);
    void handleSelect();
    void handleBackspace();
    void handleClear();
    
    // Text management
    const std::string& getCurrentInput() const { return currentInput; }
    void setCurrentInput(const std::string& text) { currentInput = text; }
    void clearInput() { currentInput.clear(); }
    
    // Rendering
    void render();
    
    // Pokemon search integration
    std::vector<std::string> searchPokemon(const std::string& query);
    bool isValidPokemonName(const std::string& name);
    
    // Keyboard layout
    void initializeLayout();
    char getCurrentKey() const;
    
    // Special keys
    bool isSpecialKey(char key) const;
    void handleSpecialKey(char key);
    
    // Auto-complete
    std::vector<std::string> getAutoCompleteOptions() const;
    void selectAutoComplete(int index);
    
private:
    // Helper functions
    void renderKey(char key, int x, int y, bool selected);
    void renderInputField();
    void renderAutoComplete();
    int getKeyIndex(char key) const;
    bool isCurrentKeySelected(int row, int col) const;
};

#endif // VIRTUAL_KEYBOARD_H
