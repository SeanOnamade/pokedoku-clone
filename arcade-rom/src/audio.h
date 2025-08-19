#ifndef AUDIO_H
#define AUDIO_H

#include <SDL2/SDL_mixer.h>
#include <string>
#include <unordered_map>

// Sound effect types
enum SoundEffect {
    SOUND_SELECT = 0,
    SOUND_CONFIRM,
    SOUND_CANCEL,
    SOUND_ERROR,
    SOUND_SUCCESS,
    SOUND_PUZZLE_COMPLETE,
    SOUND_MOVE_CURSOR,
    SOUND_INVALID_MOVE,
    NUM_SOUND_EFFECTS
};

// Music track types
enum MusicTrack {
    MUSIC_MENU = 0,
    MUSIC_PUZZLE,
    MUSIC_VICTORY,
    MUSIC_ATTRACT,
    NUM_MUSIC_TRACKS
};

class Audio {
private:
    bool audioEnabled;
    std::unordered_map<SoundEffect, Mix_Chunk*> soundEffects;
    Mix_Music* backgroundMusic;
    
public:
    Audio();
    ~Audio();
    
    // Initialization
    bool initialize();
    void cleanup();
    
    // Sound effects
    void playSound(SoundEffect effect);
    bool loadSound(const std::string& filename, SoundEffect effect);
    
    // Music
    void playMusic(MusicTrack track);
    void stopMusic();
    bool loadMusic(const std::string& filename);
    
    // Volume control
    void setMusicVolume(int volume); // 0-128
    void setSoundVolume(int volume); // 0-128
    
    // Audio state
    bool isAudioEnabled() const { return audioEnabled; }
    void setAudioEnabled(bool enabled) { audioEnabled = enabled; }
};

#endif // AUDIO_H
