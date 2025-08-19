#include "audio.h"
#include <iostream>

Audio::Audio() : audioEnabled(true) {
}

Audio::~Audio() {
    cleanup();
}

bool Audio::initialize() {
    std::cout << "🔊 Initializing Audio system..." << std::endl;
    
    // SDL_mixer is already initialized in main.cpp
    // Just verify it's working
    int frequency = 0, channels = 0;
    int chunksize = 0; (void)chunksize; // Suppress unused warning
    Uint16 format = 0;
    
    if (Mix_QuerySpec(&frequency, &format, &channels) == 0) {
        std::cout << "⚠️ SDL_mixer not properly initialized" << std::endl;
        audioEnabled = false;
        return false;
    }
    
    std::cout << "✅ Audio initialized: " << frequency << "Hz, " 
              << channels << " channels, format " << format << std::endl;
    
    // Load sound effects would go here
    // For now, we'll just use simple beeps
    
    return true;
}

void Audio::cleanup() {
    // Clean up any loaded sounds
    for (auto& pair : soundEffects) {
        if (pair.second) {
            Mix_FreeChunk(pair.second);
        }
    }
    soundEffects.clear();
    
    // Clean up music
    if (backgroundMusic) {
        Mix_FreeMusic(backgroundMusic);
        backgroundMusic = nullptr;
    }
}

void Audio::playSound(SoundEffect effect) {
    if (!audioEnabled) return;
    
    // For now, just generate simple beeps using SDL2
    // In a full implementation, you'd load .wav files
    
    switch (effect) {
        case SOUND_SELECT:
            std::cout << "🔊 *beep* (select)" << std::endl;
            break;
        case SOUND_CONFIRM:
            std::cout << "🔊 *ding* (confirm)" << std::endl;
            break;
        case SOUND_CANCEL:
            std::cout << "🔊 *buzz* (cancel)" << std::endl;
            break;
        case SOUND_ERROR:
            std::cout << "🔊 *error* (error)" << std::endl;
            break;
        case SOUND_SUCCESS:
            std::cout << "🔊 *success* (success)" << std::endl;
            break;
        case SOUND_PUZZLE_COMPLETE:
            std::cout << "🔊 *victory* (puzzle complete)" << std::endl;
            break;
        default:
            break;
    }
}

void Audio::playMusic(MusicTrack track) {
    if (!audioEnabled) return;
    
    switch (track) {
        case MUSIC_MENU:
            std::cout << "🎵 Playing menu music" << std::endl;
            break;
        case MUSIC_PUZZLE:
            std::cout << "🎵 Playing puzzle music" << std::endl;
            break;
        case MUSIC_VICTORY:
            std::cout << "🎵 Playing victory music" << std::endl;
            break;
        default:
            break;
    }
}

void Audio::stopMusic() {
    if (!audioEnabled) return;
    
    Mix_HaltMusic();
    std::cout << "🎵 Music stopped" << std::endl;
}

void Audio::setMusicVolume(int volume) {
    if (!audioEnabled) return;
    
    // Clamp volume to valid range
    volume = std::max(0, std::min(128, volume));
    Mix_VolumeMusic(volume);
    
    std::cout << "🎵 Music volume set to: " << volume << std::endl;
}

void Audio::setSoundVolume(int volume) {
    if (!audioEnabled) return;
    
    // Clamp volume to valid range
    volume = std::max(0, std::min(128, volume));
    
    // Set volume for all sound channels
    Mix_Volume(-1, volume);
    
    std::cout << "🔊 Sound volume set to: " << volume << std::endl;
}

bool Audio::loadSound(const std::string& filename, SoundEffect effect) {
    if (!audioEnabled) return false;
    
    Mix_Chunk* chunk = Mix_LoadWAV(filename.c_str());
    if (!chunk) {
        std::cout << "⚠️ Failed to load sound: " << filename << " - " << Mix_GetError() << std::endl;
        return false;
    }
    
    // Clean up existing sound if any
    if (soundEffects[effect]) {
        Mix_FreeChunk(soundEffects[effect]);
    }
    
    soundEffects[effect] = chunk;
    std::cout << "✅ Loaded sound: " << filename << std::endl;
    
    return true;
}

bool Audio::loadMusic(const std::string& filename) {
    if (!audioEnabled) return false;
    
    // Clean up existing music
    if (backgroundMusic) {
        Mix_FreeMusic(backgroundMusic);
    }
    
    backgroundMusic = Mix_LoadMUS(filename.c_str());
    if (!backgroundMusic) {
        std::cout << "⚠️ Failed to load music: " << filename << " - " << Mix_GetError() << std::endl;
        return false;
    }
    
    std::cout << "✅ Loaded music: " << filename << std::endl;
    return true;
}
