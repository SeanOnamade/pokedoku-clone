#ifndef GRAPHICS_H
#define GRAPHICS_H

#include <SDL2/SDL.h>
#include <SDL2/SDL_ttf.h>
#include <string>
#include <memory>
#include "arcade_effects.h"

class GameState;

class Graphics {
private:
    SDL_Renderer* renderer;
    TTF_Font* titleFont;
    TTF_Font* gameFont;
    TTF_Font* smallFont;
    
    // Colors (RGB)
    SDL_Color white = {255, 255, 255, 255};
    SDL_Color black = {0, 0, 0, 255};
    SDL_Color red = {255, 0, 0, 255};
    SDL_Color green = {0, 255, 0, 255};
    SDL_Color blue = {0, 0, 255, 255};
    SDL_Color yellow = {255, 255, 0, 255};
    SDL_Color gray = {128, 128, 128, 255};
    
    // Arcade effects system
    std::unique_ptr<ArcadeEffects> arcadeEffects;
    
public:
    Graphics(SDL_Renderer* renderer);
    ~Graphics();
    
    bool initialize();
    void cleanup();
    
    // Main rendering functions
    void renderGame(const GameState& gameState);
    void renderMainMenu(const GameState& gameState);
    void renderPuzzleGrid(const GameState& gameState);
    void renderPokedex(const GameState& gameState);
    void renderAttractMode(const GameState& gameState);
    
    // UI rendering helpers
    void renderText(const std::string& text, int x, int y, TTF_Font* font, SDL_Color color);
    void renderTextCentered(const std::string& text, int y, TTF_Font* font, SDL_Color color);
    void renderButton(const std::string& text, int x, int y, int width, int height, bool selected);
    void renderGrid(int x, int y, int gridSize, int cellSize);
    void renderCell(int x, int y, int size, const std::string& content, bool selected, bool correct);
    
    // Pokemon rendering
    void renderPokemonSprite(int pokemonId, int x, int y, int size);
    void renderPokemonName(const std::string& name, int x, int y);
    
    // Constraint rendering
    void renderConstraint(const std::string& constraint, int x, int y, int width);
    void renderConstraintBadge(const std::string& constraint, int x, int y);
    
    // Screen dimensions
    static const int SCREEN_WIDTH = 640;
    static const int SCREEN_HEIGHT = 480;
};

#endif // GRAPHICS_H
