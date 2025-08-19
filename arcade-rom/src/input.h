#ifndef INPUT_H
#define INPUT_H

#include <SDL2/SDL.h>

// Button constants for arcade controls
const int MAX_BUTTONS = 8;
const int BUTTON_1 = 0;  // Select/Confirm
const int BUTTON_2 = 1;  // Cancel/Back
const int BUTTON_3 = 2;  // New Puzzle
const int BUTTON_4 = 3;  // Pokédex
const int BUTTON_5 = 4;  // Difficulty
const int BUTTON_6 = 5;  // Grid Size
const int BUTTON_START = 6;  // Start/Menu
const int BUTTON_SELECT = 7; // Select/Options

// Joystick deadzone (to prevent drift)
const int JOYSTICK_DEADZONE = 8000;

class Input {
private:
    // Joystick state
    bool joystickConnected;
    SDL_Joystick* joystick;
    int joystickX, joystickY;           // Current joystick position (-1, 0, 1)
    int previousJoystickX, previousJoystickY; // Previous position for edge detection
    
    // Button states
    bool buttonStates[MAX_BUTTONS];
    bool previousButtonStates[MAX_BUTTONS];
    
    // Internal methods
    void handleKeyboardInput(SDL_Keycode key, bool pressed);
    
public:
    Input();
    ~Input();
    
    // Initialization
    bool initialize();
    void cleanup();
    
    // Event handling
    void handleEvent(const SDL_Event& event);
    void update(); // Call once per frame to update previous states
    
    // Button state queries
    bool isButtonPressed(int button) const;
    bool isButtonJustPressed(int button) const;
    bool isButtonJustReleased(int button) const;
    
    // Joystick state queries
    bool isJoystickLeft() const;
    bool isJoystickRight() const;
    bool isJoystickUp() const;
    bool isJoystickDown() const;
    bool isJoystickJustMoved() const;
    bool isJoystickJustMovedLeft() const;
    bool isJoystickJustMovedRight() const;
    bool isJoystickJustMovedUp() const;
    bool isJoystickJustMovedDown() const;
    
    // General input queries
    bool isJoystickConnected() const { return joystickConnected; }
    bool isAnyButtonPressed() const;
    bool isAnyInputJustPressed() const;
    
    // Raw joystick values (for advanced use)
    int getJoystickX() const { return joystickX; }
    int getJoystickY() const { return joystickY; }
};

#endif // INPUT_H
