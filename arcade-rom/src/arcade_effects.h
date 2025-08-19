#ifndef ARCADE_EFFECTS_H
#define ARCADE_EFFECTS_H

#include <SDL2/SDL.h>
#include <cmath>

// Arcade-specific visual effects for authentic CRT experience
class ArcadeEffects {
private:
    SDL_Renderer* renderer;
    bool effectsEnabled;
    
    // CRT effect parameters
    float scanlineIntensity;
    float phosphorGlow;
    float screenCurvature;
    
    // Animation timers
    Uint32 glowTimer;
    Uint32 flickerTimer;
    
public:
    ArcadeEffects(SDL_Renderer* renderer) 
        : renderer(renderer)
        , effectsEnabled(true)
        , scanlineIntensity(0.3f)
        , phosphorGlow(0.2f)
        , screenCurvature(0.1f)
        , glowTimer(0)
        , flickerTimer(0) {
    }
    
    // Enable/disable all effects
    void setEffectsEnabled(bool enabled) {
        effectsEnabled = enabled;
    }
    
    // Update effect timers
    void update(Uint32 currentTime) {
        glowTimer = currentTime;
        flickerTimer = currentTime;
    }
    
    // Apply scanlines effect (render after main content)
    void applyScanlines(int screenWidth, int screenHeight) {
        if (!effectsEnabled) return;
        
        SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_BLEND);
        
        // Draw horizontal scanlines
        for (int y = 0; y < screenHeight; y += 2) {
            Uint8 alpha = (Uint8)(scanlineIntensity * 255);
            SDL_SetRenderDrawColor(renderer, 0, 0, 0, alpha);
            SDL_RenderDrawLine(renderer, 0, y, screenWidth, y);
        }
        
        SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_NONE);
    }
    
    // Apply phosphor glow effect
    void applyPhosphorGlow(int x, int y, int width, int height, SDL_Color color) {
        if (!effectsEnabled) return;
        
        SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_ADD);
        
        // Create glow effect around the area
        int glowSize = 3;
        Uint8 glowAlpha = (Uint8)(phosphorGlow * 255);
        
        for (int i = 1; i <= glowSize; i++) {
            Uint8 alpha = glowAlpha / i;
            SDL_SetRenderDrawColor(renderer, color.r, color.g, color.b, alpha);
            
            SDL_Rect glowRect = {
                x - i, y - i,
                width + 2 * i, height + 2 * i
            };
            SDL_RenderDrawRect(renderer, &glowRect);
        }
        
        SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_NONE);
    }
    
    // Apply screen flicker (subtle)
    void applyScreenFlicker() {
        if (!effectsEnabled) return;
        
        // Very subtle flicker effect
        float flicker = sin(flickerTimer * 0.01f) * 0.02f + 0.98f;
        
        if (flicker < 0.99f) {
            SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_BLEND);
            Uint8 alpha = (Uint8)((1.0f - flicker) * 20);
            SDL_SetRenderDrawColor(renderer, 0, 0, 0, alpha);
            
            int w, h;
            SDL_GetRendererOutputSize(renderer, &w, &h);
            SDL_Rect screen = {0, 0, w, h};
            SDL_RenderFillRect(renderer, &screen);
            
            SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_NONE);
        }
    }
    
    // Apply retro color palette effect
    SDL_Color getRetroColor(SDL_Color original) {
        if (!effectsEnabled) return original;
        
        // Simulate limited color palette of old arcade machines
        SDL_Color retro;
        retro.r = (original.r / 64) * 64;  // Quantize to 4 levels
        retro.g = (original.g / 64) * 64;
        retro.b = (original.b / 64) * 64;
        retro.a = original.a;
        
        return retro;
    }
    
    // Create animated background for attract mode
    void renderAttractBackground(int screenWidth, int screenHeight) {
        if (!effectsEnabled) return;
        
        // Animated starfield or grid effect
        float time = glowTimer * 0.001f;
        
        SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_BLEND);
        
        // Moving grid pattern
        for (int x = 0; x < screenWidth; x += 40) {
            int offsetX = (int)(sin(time + x * 0.01f) * 10);
            Uint8 alpha = (Uint8)(50 + sin(time + x * 0.02f) * 30);
            
            SDL_SetRenderDrawColor(renderer, 0, 50, 100, alpha);
            SDL_RenderDrawLine(renderer, x + offsetX, 0, x + offsetX, screenHeight);
        }
        
        for (int y = 0; y < screenHeight; y += 40) {
            int offsetY = (int)(cos(time + y * 0.01f) * 10);
            Uint8 alpha = (Uint8)(50 + cos(time + y * 0.02f) * 30);
            
            SDL_SetRenderDrawColor(renderer, 0, 50, 100, alpha);
            SDL_RenderDrawLine(renderer, 0, y + offsetY, screenWidth, y + offsetY);
        }
        
        SDL_SetRenderDrawBlendMode(renderer, SDL_BLENDMODE_NONE);
    }
    
    // Create pulsing effect for selected items
    Uint8 getPulseAlpha(float speed = 1.0f) {
        return (Uint8)(128 + sin(glowTimer * 0.005f * speed) * 127);
    }
    
    // Create rainbow effect for special occasions
    SDL_Color getRainbowColor(float offset = 0.0f) {
        float time = (glowTimer * 0.003f) + offset;
        SDL_Color rainbow;
        
        rainbow.r = (Uint8)(128 + sin(time) * 127);
        rainbow.g = (Uint8)(128 + sin(time + 2.094f) * 127);  // 2π/3
        rainbow.b = (Uint8)(128 + sin(time + 4.188f) * 127);  // 4π/3
        rainbow.a = 255;
        
        return rainbow;
    }
    
    // Settings
    void setScanlineIntensity(float intensity) {
        scanlineIntensity = std::max(0.0f, std::min(1.0f, intensity));
    }
    
    void setPhosphorGlow(float glow) {
        phosphorGlow = std::max(0.0f, std::min(1.0f, glow));
    }
    
    float getScanlineIntensity() const { return scanlineIntensity; }
    float getPhosphorGlow() const { return phosphorGlow; }
    bool getEffectsEnabled() const { return effectsEnabled; }
};

#endif // ARCADE_EFFECTS_H
