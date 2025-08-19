#include <SDL2/SDL.h>
#include <SDL2/SDL_image.h>
#include <SDL2/SDL_mixer.h>
#include <SDL2/SDL_ttf.h>
#include <iostream>
#include <memory>

#include "common.h"
#include "pokemon_data.h"
#include "puzzle_engine.h"
#include "graphics.h"
#include "input.h"
#include "audio.h"
#include "game_state.h"

// Screen dimensions - arcade friendly
const int SCREEN_WIDTH = 640;
const int SCREEN_HEIGHT = 480;
const int TARGET_FPS = 60;

class PokedokuArcade {
private:
    SDL_Window* window;
    SDL_Renderer* renderer;
    std::unique_ptr<Graphics> graphics;
    std::unique_ptr<Input> input;
    std::unique_ptr<Audio> audio;
    std::unique_ptr<GameState> gameState;
    bool running;
    
public:
    PokedokuArcade() : window(nullptr), renderer(nullptr), running(false) {}
    
    ~PokedokuArcade() {
        cleanup();
    }
    
    bool initialize() {
        std::cout << "🎮 Initializing Pokédoku Arcade ROM..." << std::endl;
        
        // Initialize SDL
        if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO | SDL_INIT_JOYSTICK) < 0) {
            std::cerr << "❌ SDL initialization failed: " << SDL_GetError() << std::endl;
            return false;
        }
        
        // Initialize SDL_image
        int imgFlags = IMG_INIT_PNG;
        if (!(IMG_Init(imgFlags) & imgFlags)) {
            std::cerr << "❌ SDL_image initialization failed: " << IMG_GetError() << std::endl;
            return false;
        }
        
        // Initialize SDL_mixer
        if (Mix_OpenAudio(44100, MIX_DEFAULT_FORMAT, 2, 2048) < 0) {
            std::cerr << "❌ SDL_mixer initialization failed: " << Mix_GetError() << std::endl;
            return false;
        }
        
        // Initialize SDL_ttf
        if (TTF_Init() == -1) {
            std::cerr << "❌ SDL_ttf initialization failed: " << TTF_GetError() << std::endl;
            return false;
        }
        
        // Create window
        window = SDL_CreateWindow(
            "Pokédoku Arcade",
            SDL_WINDOWPOS_UNDEFINED,
            SDL_WINDOWPOS_UNDEFINED,
            SCREEN_WIDTH,
            SCREEN_HEIGHT,
            SDL_WINDOW_SHOWN
        );
        
        if (!window) {
            std::cerr << "❌ Window creation failed: " << SDL_GetError() << std::endl;
            return false;
        }
        
        // Create renderer
        renderer = SDL_CreateRenderer(window, -1, SDL_RENDERER_ACCELERATED | SDL_RENDERER_PRESENTVSYNC);
        if (!renderer) {
            std::cerr << "❌ Renderer creation failed: " << SDL_GetError() << std::endl;
            return false;
        }
        
        // Set renderer draw color (black background)
        SDL_SetRenderDrawColor(renderer, 0, 0, 0, 255);
        
        // Initialize subsystems
        graphics = std::make_unique<Graphics>(renderer);
        input = std::make_unique<Input>();
        audio = std::make_unique<Audio>();
        gameState = std::make_unique<GameState>();
        
        if (!graphics->initialize() || !input->initialize() || !audio->initialize()) {
            std::cerr << "❌ Subsystem initialization failed" << std::endl;
            return false;
        }
        
        std::cout << "✅ Pokédoku Arcade initialized successfully!" << std::endl;
        std::cout << "📊 Pokemon Database: " << POKEMON_COUNT << " entries loaded" << std::endl;
        
        running = true;
        return true;
    }
    
    void run() {
        std::cout << "🚀 Starting game loop..." << std::endl;
        
        Uint32 frameStart;
        int frameTime;
        const int frameDelay = 1000 / TARGET_FPS;
        
        while (running) {
            frameStart = SDL_GetTicks();
            
            handleEvents();
            update();
            render();
            
            frameTime = SDL_GetTicks() - frameStart;
            if (frameDelay > frameTime) {
                SDL_Delay(frameDelay - frameTime);
            }
        }
    }
    
private:
    void handleEvents() {
        SDL_Event event;
        while (SDL_PollEvent(&event)) {
            if (event.type == SDL_QUIT) {
                running = false;
                return;
            }
            
            // Process input
            input->handleEvent(event);
            
            // Handle game-specific events
            switch (event.type) {
                case SDL_KEYDOWN:
                    handleKeyDown(event.key.keysym.sym);
                    break;
                case SDL_JOYBUTTONDOWN:
                    handleJoystickButton(event.jbutton.button);
                    break;
            }
        }
    }
    
    void handleKeyDown(SDL_Keycode key) {
        switch (key) {
            case SDLK_ESCAPE:
                running = false;
                break;
            case SDLK_SPACE:
                gameState->generateNewPuzzle();
                break;
            case SDLK_r:
                gameState->reset();
                break;
            default:
                break;
        }
    }
    
    void handleJoystickButton(Uint8 button) {
        // Map joystick buttons to game actions
        switch (button) {
            case 0: // Button 1 - Select/Confirm
                gameState->handleSelect();
                break;
            case 1: // Button 2 - Cancel/Back
                gameState->handleCancel();
                break;
            case 2: // Button 3 - New Puzzle
                gameState->generateNewPuzzle();
                break;
            case 3: // Button 4 - Pokédex
                gameState->togglePokedex();
                break;
            case 4: // Button 5 - Difficulty
                gameState->cycleDifficulty();
                break;
            case 5: // Button 6 - Grid Size
                gameState->cycleGridSize();
                break;
            default:
                break;
        }
    }
    
    void update() {
        // Update input state
        input->update();
        
        // Update game state
        gameState->update();
        
        // Handle joystick movement
        if (input->isJoystickConnected()) {
            int deltaX = 0, deltaY = 0;
            
            if (input->isJoystickLeft()) deltaX = -1;
            if (input->isJoystickRight()) deltaX = 1;
            if (input->isJoystickUp()) deltaY = -1;
            if (input->isJoystickDown()) deltaY = 1;
            
            if (deltaX != 0 || deltaY != 0) {
                gameState->handleMovement(deltaX, deltaY);
            }
        }
    }
    
    void render() {
        // Clear screen
        SDL_SetRenderDrawColor(renderer, 0, 0, 0, 255);
        SDL_RenderClear(renderer);
        
        // Render game
        graphics->renderGame(*gameState);
        
        // Present to screen
        SDL_RenderPresent(renderer);
    }
    
    void cleanup() {
        std::cout << "🧹 Cleaning up..." << std::endl;
        
        // Cleanup subsystems
        graphics.reset();
        input.reset();
        audio.reset();
        gameState.reset();
        
        // Cleanup SDL
        if (renderer) {
            SDL_DestroyRenderer(renderer);
            renderer = nullptr;
        }
        
        if (window) {
            SDL_DestroyWindow(window);
            window = nullptr;
        }
        
        TTF_Quit();
        Mix_Quit();
        IMG_Quit();
        SDL_Quit();
        
        std::cout << "✅ Cleanup complete" << std::endl;
    }
};

int main(int argc, char* argv[]) {
    (void)argc; // Suppress unused parameter warning
    (void)argv; // Suppress unused parameter warning
    std::cout << "🕹️  POKÉDOKU ARCADE ROM v1.0.0" << std::endl;
    std::cout << "=================================" << std::endl;
    
    PokedokuArcade game;
    
    if (!game.initialize()) {
        std::cerr << "❌ Failed to initialize game" << std::endl;
        return 1;
    }
    
    game.run();
    
    std::cout << "👋 Thanks for playing Pokédoku Arcade!" << std::endl;
    return 0;
}
