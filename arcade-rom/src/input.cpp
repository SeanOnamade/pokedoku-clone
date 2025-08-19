#include "input.h"
#include <iostream>

Input::Input() : joystickConnected(false), joystick(nullptr) {
    // Initialize button states
    for (int i = 0; i < MAX_BUTTONS; i++) {
        buttonStates[i] = false;
        previousButtonStates[i] = false;
    }
    
    // Initialize joystick states
    joystickX = 0;
    joystickY = 0;
    previousJoystickX = 0;
    previousJoystickY = 0;
}

Input::~Input() {
    cleanup();
}

bool Input::initialize() {
    std::cout << "🎮 Initializing Input system..." << std::endl;
    
    // Initialize SDL joystick subsystem
    if (SDL_NumJoysticks() > 0) {
        joystick = SDL_JoystickOpen(0);
        if (joystick) {
            joystickConnected = true;
            std::cout << "✅ Joystick connected: " << SDL_JoystickName(joystick) << std::endl;
        } else {
            std::cout << "⚠️ Failed to open joystick" << std::endl;
        }
    } else {
        std::cout << "ℹ️ No joysticks detected, using keyboard controls" << std::endl;
    }
    
    std::cout << "✅ Input system initialized" << std::endl;
    return true;
}

void Input::cleanup() {
    if (joystick) {
        SDL_JoystickClose(joystick);
        joystick = nullptr;
        joystickConnected = false;
    }
}

void Input::handleEvent(const SDL_Event& event) {
    switch (event.type) {
        case SDL_JOYBUTTONDOWN:
            if (event.jbutton.button < MAX_BUTTONS) {
                buttonStates[event.jbutton.button] = true;
            }
            break;
            
        case SDL_JOYBUTTONUP:
            if (event.jbutton.button < MAX_BUTTONS) {
                buttonStates[event.jbutton.button] = false;
            }
            break;
            
        case SDL_JOYAXISMOTION:
            // Handle joystick movement (axis 0 = X, axis 1 = Y)
            if (event.jaxis.axis == 0) {
                // X axis - left/right
                if (event.jaxis.value < -JOYSTICK_DEADZONE) {
                    joystickX = -1; // Left
                } else if (event.jaxis.value > JOYSTICK_DEADZONE) {
                    joystickX = 1;  // Right
                } else {
                    joystickX = 0;  // Center
                }
            } else if (event.jaxis.axis == 1) {
                // Y axis - up/down
                if (event.jaxis.value < -JOYSTICK_DEADZONE) {
                    joystickY = -1; // Up
                } else if (event.jaxis.value > JOYSTICK_DEADZONE) {
                    joystickY = 1;  // Down
                } else {
                    joystickY = 0;  // Center
                }
            }
            break;
            
        case SDL_JOYHATMOTION:
            // Handle D-pad (hat) movement
            switch (event.jhat.value) {
                case SDL_HAT_LEFT:
                    joystickX = -1;
                    joystickY = 0;
                    break;
                case SDL_HAT_RIGHT:
                    joystickX = 1;
                    joystickY = 0;
                    break;
                case SDL_HAT_UP:
                    joystickX = 0;
                    joystickY = -1;
                    break;
                case SDL_HAT_DOWN:
                    joystickX = 0;
                    joystickY = 1;
                    break;
                case SDL_HAT_LEFTUP:
                    joystickX = -1;
                    joystickY = -1;
                    break;
                case SDL_HAT_RIGHTUP:
                    joystickX = 1;
                    joystickY = -1;
                    break;
                case SDL_HAT_LEFTDOWN:
                    joystickX = -1;
                    joystickY = 1;
                    break;
                case SDL_HAT_RIGHTDOWN:
                    joystickX = 1;
                    joystickY = 1;
                    break;
                default:
                    joystickX = 0;
                    joystickY = 0;
                    break;
            }
            break;
            
        case SDL_KEYDOWN:
            // Handle keyboard as backup controls
            handleKeyboardInput(event.key.keysym.sym, true);
            break;
            
        case SDL_KEYUP:
            handleKeyboardInput(event.key.keysym.sym, false);
            break;
    }
}

void Input::handleKeyboardInput(SDL_Keycode key, bool pressed) {
    switch (key) {
        // Arrow keys and WASD for movement
        case SDLK_LEFT:
        case SDLK_a:
            joystickX = pressed ? -1 : 0;
            break;
        case SDLK_RIGHT:
        case SDLK_d:
            joystickX = pressed ? 1 : 0;
            break;
        case SDLK_UP:
        case SDLK_w:
            joystickY = pressed ? -1 : 0;
            break;
        case SDLK_DOWN:
        case SDLK_s:
            joystickY = pressed ? 1 : 0;
            break;
            
        // Button mappings
        case SDLK_SPACE:
        case SDLK_RETURN:
            buttonStates[BUTTON_1] = pressed; // Select/Confirm
            break;
        case SDLK_ESCAPE:
        case SDLK_BACKSPACE:
            buttonStates[BUTTON_2] = pressed; // Cancel/Back
            break;
        case SDLK_r:
            buttonStates[BUTTON_3] = pressed; // New Puzzle
            break;
        case SDLK_p:
            buttonStates[BUTTON_4] = pressed; // Pokédex
            break;
        case SDLK_t:
            buttonStates[BUTTON_5] = pressed; // Difficulty
            break;
        case SDLK_g:
            buttonStates[BUTTON_6] = pressed; // Grid Size
            break;
    }
}

void Input::update() {
    // Store previous states for edge detection
    for (int i = 0; i < MAX_BUTTONS; i++) {
        previousButtonStates[i] = buttonStates[i];
    }
    previousJoystickX = joystickX;
    previousJoystickY = joystickY;
}

bool Input::isButtonPressed(int button) const {
    return button >= 0 && button < MAX_BUTTONS && buttonStates[button];
}

bool Input::isButtonJustPressed(int button) const {
    return button >= 0 && button < MAX_BUTTONS && 
           buttonStates[button] && !previousButtonStates[button];
}

bool Input::isButtonJustReleased(int button) const {
    return button >= 0 && button < MAX_BUTTONS && 
           !buttonStates[button] && previousButtonStates[button];
}

bool Input::isJoystickLeft() const {
    return joystickX < 0;
}

bool Input::isJoystickRight() const {
    return joystickX > 0;
}

bool Input::isJoystickUp() const {
    return joystickY < 0;
}

bool Input::isJoystickDown() const {
    return joystickY > 0;
}

bool Input::isJoystickJustMoved() const {
    return (joystickX != previousJoystickX) || (joystickY != previousJoystickY);
}

bool Input::isJoystickJustMovedLeft() const {
    return joystickX < 0 && previousJoystickX >= 0;
}

bool Input::isJoystickJustMovedRight() const {
    return joystickX > 0 && previousJoystickX <= 0;
}

bool Input::isJoystickJustMovedUp() const {
    return joystickY < 0 && previousJoystickY >= 0;
}

bool Input::isJoystickJustMovedDown() const {
    return joystickY > 0 && previousJoystickY <= 0;
}

bool Input::isAnyButtonPressed() const {
    for (int i = 0; i < MAX_BUTTONS; i++) {
        if (buttonStates[i]) return true;
    }
    return joystickX != 0 || joystickY != 0;
}

bool Input::isAnyInputJustPressed() const {
    for (int i = 0; i < MAX_BUTTONS; i++) {
        if (isButtonJustPressed(i)) return true;
    }
    return isJoystickJustMoved();
}
