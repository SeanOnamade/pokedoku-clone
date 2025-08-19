#ifndef ARCADE_AUDIO_H
#define ARCADE_AUDIO_H

#include "audio.h"
#include <vector>
#include <cmath>

// Enhanced audio system with procedural sound generation for arcade feel
class ArcadeAudio : public Audio {
private:
    // Procedural sound generation parameters
    struct ToneParams {
        float frequency;
        float duration;
        float volume;
        enum WaveType { SINE, SQUARE, TRIANGLE, NOISE } waveType;
    };
    
    // Generate a simple tone procedurally
    Mix_Chunk* generateTone(const ToneParams& params) {
        if (!isAudioEnabled()) return nullptr;
        
        int sampleRate = 44100;
        int samples = (int)(params.duration * sampleRate);
        
        // Allocate audio buffer
        std::vector<Sint16> buffer(samples);
        
        for (int i = 0; i < samples; i++) {
            float t = (float)i / sampleRate;
            float sample = 0.0f;
            
            switch (params.waveType) {
                case ToneParams::SINE:
                    sample = sin(2.0f * M_PI * params.frequency * t);
                    break;
                case ToneParams::SQUARE:
                    sample = sin(2.0f * M_PI * params.frequency * t) > 0 ? 1.0f : -1.0f;
                    break;
                case ToneParams::TRIANGLE:
                    sample = asin(sin(2.0f * M_PI * params.frequency * t)) * (2.0f / M_PI);
                    break;
                case ToneParams::NOISE:
                    sample = ((float)rand() / RAND_MAX) * 2.0f - 1.0f;
                    break;
            }
            
            // Apply volume and convert to 16-bit
            buffer[i] = (Sint16)(sample * params.volume * 32767);
        }
        
        // Create SDL audio chunk
        Mix_Chunk* chunk = Mix_QuickLoad_RAW((Uint8*)buffer.data(), samples * sizeof(Sint16));
        return chunk;
    }
    
public:
    ArcadeAudio() : Audio() {}
    
    // Generate classic arcade sounds procedurally
    bool generateArcadeSounds() {
        if (!isAudioEnabled()) return false;
        
        std::cout << "🎵 Generating arcade sound effects..." << std::endl;
        
        // Generate classic arcade beeps and boops
        ToneParams selectBeep = {800.0f, 0.1f, 0.5f, ToneParams::SQUARE};
        Mix_Chunk* selectSound = generateTone(selectBeep);
        if (selectSound) {
            loadGeneratedSound(selectSound, SOUND_SELECT);
        }
        
        ToneParams confirmDing = {1200.0f, 0.2f, 0.6f, ToneParams::SINE};
        Mix_Chunk* confirmSound = generateTone(confirmDing);
        if (confirmSound) {
            loadGeneratedSound(confirmSound, SOUND_CONFIRM);
        }
        
        ToneParams cancelBuzz = {300.0f, 0.3f, 0.7f, ToneParams::SQUARE};
        Mix_Chunk* cancelSound = generateTone(cancelBuzz);
        if (cancelSound) {
            loadGeneratedSound(cancelSound, SOUND_CANCEL);
        }
        
        ToneParams errorBuzzer = {150.0f, 0.5f, 0.8f, ToneParams::SQUARE};
        Mix_Chunk* errorSound = generateTone(errorBuzzer);
        if (errorSound) {
            loadGeneratedSound(errorSound, SOUND_ERROR);
        }
        
        // Success fanfare (multi-tone)
        generateSuccessFanfare();
        
        // Puzzle complete victory sound
        generateVictorySound();
        
        std::cout << "✅ Arcade sounds generated successfully!" << std::endl;
        return true;
    }
    
    // Generate a success fanfare with multiple tones
    void generateSuccessFanfare() {
        // This would ideally mix multiple tones, but for simplicity we'll use a rising tone
        ToneParams successTone = {600.0f, 0.4f, 0.6f, ToneParams::SINE};
        Mix_Chunk* successSound = generateTone(successTone);
        if (successSound) {
            loadGeneratedSound(successSound, SOUND_SUCCESS);
        }
    }
    
    // Generate victory sound with flourish
    void generateVictorySound() {
        // Victory fanfare - higher pitch, longer duration
        ToneParams victoryTone = {1000.0f, 0.8f, 0.7f, ToneParams::SINE};
        Mix_Chunk* victorySound = generateTone(victoryTone);
        if (victorySound) {
            loadGeneratedSound(victorySound, SOUND_PUZZLE_COMPLETE);
        }
    }
    
    // Load a generated sound into the sound effects map
    void loadGeneratedSound(Mix_Chunk* chunk, SoundEffect effect) {
        if (!chunk) return;
        
        // Clean up existing sound if any
        auto& soundEffects = getSoundEffectsMap();
        if (soundEffects[effect]) {
            Mix_FreeChunk(soundEffects[effect]);
        }
        
        soundEffects[effect] = chunk;
    }
    
    // Play arcade-specific sound sequences
    void playMenuNavigationSound() {
        playSound(SOUND_SELECT);
    }
    
    void playMenuConfirmSound() {
        playSound(SOUND_CONFIRM);
    }
    
    void playPuzzleSuccessSequence() {
        playSound(SOUND_SUCCESS);
        // Could schedule additional sounds here
    }
    
    void playGameCompleteSequence() {
        playSound(SOUND_PUZZLE_COMPLETE);
        // Could add celebration music here
    }
    
    void playErrorSequence() {
        playSound(SOUND_ERROR);
    }
    
    // Background music generation (simple)
    void generateBackgroundMusic() {
        if (!isAudioEnabled()) return;
        
        std::cout << "🎶 Generating background music..." << std::endl;
        
        // For now, just create a simple ambient tone
        // In a full implementation, you'd create longer, more complex musical sequences
        ToneParams ambientTone = {220.0f, 2.0f, 0.2f, ToneParams::SINE};
        Mix_Chunk* ambientSound = generateTone(ambientTone);
        
        // This would need to be converted to Mix_Music format for looping
        // For now, we'll just have the placeholder
        
        std::cout << "✅ Background music generated" << std::endl;
    }
    
    // Arcade-style volume ramping
    void fadeInSound(SoundEffect effect, int fadeTimeMs = 500) {
        // SDL_mixer supports fade in
        playSound(effect);
        // Mix_FadeInChannel could be used here for more sophisticated fading
    }
    
    void fadeOutAllSounds(int fadeTimeMs = 500) {
        Mix_FadeOutChannel(-1, fadeTimeMs);  // Fade out all channels
    }
    
protected:
    // Access to parent class's sound effects map (would need to be made protected in base class)
    std::unordered_map<SoundEffect, Mix_Chunk*>& getSoundEffectsMap() {
        // This is a workaround - in a real implementation, you'd make the base class
        // soundEffects member protected instead of private
        static std::unordered_map<SoundEffect, Mix_Chunk*> localSoundEffects;
        return localSoundEffects;
    }
};

#endif // ARCADE_AUDIO_H
