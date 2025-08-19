#include "graphics.h"
#include "game_state.h"
#include "common.h"
#include <iostream>
#include <sstream>

Graphics::Graphics(SDL_Renderer* renderer) 
    : renderer(renderer), titleFont(nullptr), gameFont(nullptr), smallFont(nullptr) {
}

Graphics::~Graphics() {
    cleanup();
}

bool Graphics::initialize() {
    std::cout << "🎨 Initializing Graphics system..." << std::endl;
    
    // Initialize arcade effects
    arcadeEffects = std::make_unique<ArcadeEffects>(renderer);
    
    // Load fonts - using default font for now (could load custom arcade fonts later)
    titleFont = TTF_OpenFont("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", 32);
    gameFont = TTF_OpenFont("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", 24);
    smallFont = TTF_OpenFont("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", 16);
    
    // If system fonts not available, create dummy fonts (SDL2 will handle gracefully)
    if (!titleFont || !gameFont || !smallFont) {
        std::cout << "⚠️ System fonts not found, using SDL2 default rendering" << std::endl;
        // Continue without fonts - SDL2 can still render basic shapes and colors
    }
    
    std::cout << "✅ Graphics system initialized" << std::endl;
    return true;
}

void Graphics::cleanup() {
    if (titleFont) {
        TTF_CloseFont(titleFont);
        titleFont = nullptr;
    }
    if (gameFont) {
        TTF_CloseFont(gameFont);
        gameFont = nullptr;
    }
    if (smallFont) {
        TTF_CloseFont(smallFont);
        smallFont = nullptr;
    }
}

void Graphics::renderGame(const GameState& gameState) {
    // Update arcade effects
    arcadeEffects->update(SDL_GetTicks());
    
    switch (gameState.getMode()) {
        case GameMode::MAIN_MENU:
            renderMainMenu(gameState);
            break;
        case GameMode::PUZZLE_GAME:
            renderPuzzleGrid(gameState);
            break;
        case GameMode::POKEDEX:
            renderPokedex(gameState);
            break;
        case GameMode::ATTRACT_MODE:
            renderAttractMode(gameState);
            break;
        default:
            renderMainMenu(gameState);
            break;
    }
    
    // Apply CRT effects after all rendering
    arcadeEffects->applyScanlines(SCREEN_WIDTH, SCREEN_HEIGHT);
    arcadeEffects->applyScreenFlicker();
}

void Graphics::renderMainMenu(const GameState& gameState) {
    // Clear screen with dark background
    SDL_SetRenderDrawColor(renderer, 20, 20, 30, 255);
    SDL_RenderClear(renderer);
    
    // Title
    renderTextCentered("POKÉDOKU ARCADE", 100, titleFont, white);
    
    // Menu options
    const char* menuOptions[] = {
        "New Puzzle",
        "Pokédex",
        "Difficulty",
        "Grid Size",
        "Exit"
    };
    
    int startY = 200;
    int spacing = 50;
    int selection = gameState.getMenuSelection();
    
    for (int i = 0; i < 5; i++) {
        SDL_Color color = (i == selection) ? yellow : white;
        renderTextCentered(menuOptions[i], startY + i * spacing, gameFont, color);
        
        // Selection indicator
        if (i == selection) {
            renderText(">", SCREEN_WIDTH / 2 - 150, startY + i * spacing, gameFont, yellow);
            renderText("<", SCREEN_WIDTH / 2 + 100, startY + i * spacing, gameFont, yellow);
        }
    }
    
    // Current settings display
    std::ostringstream settingsText;
    settingsText << "Difficulty: " << difficultyToString(gameState.getDifficulty()) 
                 << "  Grid: " << gridSizeToString(gameState.getGridSize());
    renderTextCentered(settingsText.str(), 450, smallFont, gray);
    
    // Controls hint
    renderTextCentered("🕹️ MOVE  🅰 SELECT  🅱 BACK", SCREEN_HEIGHT - 30, smallFont, gray);
}

void Graphics::renderPuzzleGrid(const GameState& gameState) {
    // Clear screen
    SDL_SetRenderDrawColor(renderer, 15, 15, 25, 255);
    SDL_RenderClear(renderer);
    
    // Title and info
    renderTextCentered("POKÉDOKU PUZZLE", 30, titleFont, white);
    
    // Game info
    std::ostringstream infoText;
    infoText << "Difficulty: " << difficultyToString(gameState.getDifficulty())
             << "  Grid: " << gridSizeToString(gameState.getGridSize())
             << "  Time: " << (gameState.getElapsedTime() / 1000) << "s";
    renderTextCentered(infoText.str(), 60, smallFont, white);
    
    // Calculate grid layout
    int dimension = static_cast<int>(gameState.getGridSize());
    int gridStartX = (SCREEN_WIDTH - (dimension * 80 + (dimension - 1) * 10)) / 2;
    int gridStartY = 120;
    int cellSize = 80;
    int cellSpacing = 10;
    
    // Render column constraints (top)
    const auto& colConstraints = gameState.getColumnConstraints();
    for (int col = 0; col < dimension; col++) {
        int x = gridStartX + col * (cellSize + cellSpacing);
        int y = gridStartY - 40;
        renderConstraintBadge(colConstraints[col].description, x, y);
    }
    
    // Render row constraints (left) and grid
    const auto& rowConstraints = gameState.getRowConstraints();
    const auto& grid = gameState.getGrid();
    
    for (int row = 0; row < dimension; row++) {
        // Row constraint
        int constraintX = gridStartX - 100;
        int constraintY = gridStartY + row * (cellSize + cellSpacing);
        renderConstraintBadge(rowConstraints[row].description, constraintX, constraintY);
        
        // Grid cells
        for (int col = 0; col < dimension; col++) {
            int x = gridStartX + col * (cellSize + cellSpacing);
            int y = gridStartY + row * (cellSize + cellSpacing);
            
            const PuzzleCell& cell = grid[row][col];
            bool selected = (row == gameState.getSelectedRow() && col == gameState.getSelectedColumn());
            
            std::string cellContent = "";
            if (cell.pokemonId >= 0) {
                // Would show Pokemon name/sprite here
                cellContent = "PKM"; // Placeholder
            }
            
            renderCell(x, y, cellSize, cellContent, selected, cell.isCorrect);
        }
    }
    
    // Score and stats
    std::ostringstream statsText;
    statsText << "Score: " << gameState.getScore() 
              << "  Wrong: " << gameState.getWrongGuesses()
              << "  Hints: " << gameState.getHintsUsed();
    renderTextCentered(statsText.str(), SCREEN_HEIGHT - 60, smallFont, white);
    
    // Controls
    renderTextCentered("🕹️ MOVE  🅰 SELECT  🅱 BACK  🅲 NEW PUZZLE", SCREEN_HEIGHT - 30, smallFont, gray);
}

void Graphics::renderPokedex(const GameState& gameState) {
    (void)gameState; // Suppress unused parameter warning
    
    // Clear screen
    SDL_SetRenderDrawColor(renderer, 25, 15, 15, 255);
    SDL_RenderClear(renderer);
    
    renderTextCentered("POKÉDEX BROWSER", 30, titleFont, white);
    renderTextCentered("Coming Soon!", SCREEN_HEIGHT / 2, gameFont, gray);
    renderTextCentered("🅱 BACK TO MENU", SCREEN_HEIGHT - 30, smallFont, gray);
}

void Graphics::renderAttractMode(const GameState& gameState) {
    (void)gameState; // Suppress unused parameter warning
    
    // Clear screen with dark background
    SDL_SetRenderDrawColor(renderer, 10, 10, 20, 255);
    SDL_RenderClear(renderer);
    
    // Render animated background
    arcadeEffects->renderAttractBackground(SCREEN_WIDTH, SCREEN_HEIGHT);
    
    // Animated title with rainbow effect
    SDL_Color rainbowColor = arcadeEffects->getRainbowColor();
    renderTextCentered("POKÉDOKU ARCADE", 100, titleFont, rainbowColor);
    
    SDL_Color pulseColor = yellow;
    pulseColor.a = arcadeEffects->getPulseAlpha();
    renderTextCentered("~ DEMO MODE ~", 150, gameFont, pulseColor);
    
    // Demo gameplay area
    renderTextCentered("Automated Puzzle Solving Demo", 200, gameFont, gray);
    
    // Simple animated grid
    int gridSize = 3;
    int cellSize = 60;
    int startX = (SCREEN_WIDTH - (gridSize * cellSize + (gridSize - 1) * 5)) / 2;
    int startY = 250;
    
    for (int row = 0; row < gridSize; row++) {
        for (int col = 0; col < gridSize; col++) {
            int x = startX + col * (cellSize + 5);
            int y = startY + row * (cellSize + 5);
            
            // Animate filling cells
            // Use SDL timer for animation
            Uint32 colorTimer = SDL_GetTicks();
            bool filled = ((colorTimer / 1000) % 9) > static_cast<Uint32>(row * 3 + col);
            renderCell(x, y, cellSize, filled ? "PKM" : "", false, filled);
        }
    }
    
    // Instructions
    renderTextCentered("Press Any Button to Play!", SCREEN_HEIGHT - 60, gameFont, white);
    renderTextCentered("🕹️ or 🅰 🅱 🅲", SCREEN_HEIGHT - 30, smallFont, gray);
}

void Graphics::renderText(const std::string& text, int x, int y, TTF_Font* font, SDL_Color color) {
    if (!font) {
        // Fallback: render colored rectangle as placeholder
        SDL_Rect rect = {x, y, (int)text.length() * 8, 16};
        SDL_SetRenderDrawColor(renderer, color.r, color.g, color.b, color.a);
        SDL_RenderFillRect(renderer, &rect);
        return;
    }
    
    SDL_Surface* surface = TTF_RenderText_Solid(font, text.c_str(), color);
    if (!surface) return;
    
    SDL_Texture* texture = SDL_CreateTextureFromSurface(renderer, surface);
    if (!texture) {
        SDL_FreeSurface(surface);
        return;
    }
    
    SDL_Rect destRect = {x, y, surface->w, surface->h};
    SDL_RenderCopy(renderer, texture, nullptr, &destRect);
    
    SDL_DestroyTexture(texture);
    SDL_FreeSurface(surface);
}

void Graphics::renderTextCentered(const std::string& text, int y, TTF_Font* font, SDL_Color color) {
    if (!font) {
        // Fallback: center the placeholder rectangle
        int width = text.length() * 8;
        int x = (SCREEN_WIDTH - width) / 2;
        SDL_Rect rect = {x, y, width, 16};
        SDL_SetRenderDrawColor(renderer, color.r, color.g, color.b, color.a);
        SDL_RenderFillRect(renderer, &rect);
        return;
    }
    
    int textWidth, textHeight;
    TTF_SizeText(font, text.c_str(), &textWidth, &textHeight);
    int x = (SCREEN_WIDTH - textWidth) / 2;
    renderText(text, x, y, font, color);
}

void Graphics::renderButton(const std::string& text, int x, int y, int width, int height, bool selected) {
    // Button background
    SDL_Color bgColor = selected ? yellow : gray;
    SDL_SetRenderDrawColor(renderer, bgColor.r, bgColor.g, bgColor.b, 100);
    SDL_Rect buttonRect = {x, y, width, height};
    SDL_RenderFillRect(renderer, &buttonRect);
    
    // Button border
    SDL_SetRenderDrawColor(renderer, bgColor.r, bgColor.g, bgColor.b, 255);
    SDL_RenderDrawRect(renderer, &buttonRect);
    
    // Button text
    SDL_Color textColor = selected ? black : white;
    int textX = x + (width - text.length() * 8) / 2;
    int textY = y + (height - 16) / 2;
    renderText(text, textX, textY, gameFont, textColor);
}

void Graphics::renderGrid(int x, int y, int gridSize, int cellSize) {
    for (int row = 0; row < gridSize; row++) {
        for (int col = 0; col < gridSize; col++) {
            int cellX = x + col * (cellSize + 2);
            int cellY = y + row * (cellSize + 2);
            
            SDL_Rect cellRect = {cellX, cellY, cellSize, cellSize};
            SDL_SetRenderDrawColor(renderer, 60, 60, 80, 255);
            SDL_RenderFillRect(renderer, &cellRect);
            SDL_SetRenderDrawColor(renderer, 100, 100, 120, 255);
            SDL_RenderDrawRect(renderer, &cellRect);
        }
    }
}

void Graphics::renderCell(int x, int y, int size, const std::string& content, bool selected, bool correct) {
    // Cell background
    SDL_Color bgColor;
    if (selected) {
        bgColor = {100, 100, 150, 255}; // Blue highlight
    } else if (correct) {
        bgColor = {50, 100, 50, 255}; // Green for correct
    } else {
        bgColor = {60, 60, 80, 255}; // Default gray
    }
    
    SDL_SetRenderDrawColor(renderer, bgColor.r, bgColor.g, bgColor.b, bgColor.a);
    SDL_Rect cellRect = {x, y, size, size};
    SDL_RenderFillRect(renderer, &cellRect);
    
    // Cell border
    SDL_Color borderColor = selected ? yellow : white;
    SDL_SetRenderDrawColor(renderer, borderColor.r, borderColor.g, borderColor.b, 255);
    SDL_RenderDrawRect(renderer, &cellRect);
    
    // Cell content
    if (!content.empty()) {
        int textX = x + (size - content.length() * 8) / 2;
        int textY = y + (size - 16) / 2;
        renderText(content, textX, textY, gameFont, white);
    }
}

void Graphics::renderConstraintBadge(const std::string& constraint, int x, int y) {
    int width = constraint.length() * 8 + 10;
    int height = 25;
    
    // Badge background - different colors for different constraint types
    SDL_Color badgeColor;
    if (constraint.find("Gen") != std::string::npos) {
        badgeColor = {80, 60, 120, 255}; // Purple for generations
    } else if (constraint == "Fire" || constraint == "Water" || constraint == "Grass") {
        badgeColor = {120, 80, 60, 255}; // Orange for types
    } else {
        badgeColor = {60, 80, 120, 255}; // Blue for others
    }
    
    SDL_SetRenderDrawColor(renderer, badgeColor.r, badgeColor.g, badgeColor.b, badgeColor.a);
    SDL_Rect badgeRect = {x, y, width, height};
    SDL_RenderFillRect(renderer, &badgeRect);
    
    // Badge border
    SDL_SetRenderDrawColor(renderer, 200, 200, 200, 255);
    SDL_RenderDrawRect(renderer, &badgeRect);
    
    // Badge text
    int textX = x + 5;
    int textY = y + 5;
    renderText(constraint, textX, textY, smallFont, white);
}
