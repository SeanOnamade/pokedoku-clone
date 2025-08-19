# 🕹️ Pokédoku Arcade Controls

This document describes the control scheme for Pokédoku Arcade, designed for authentic arcade cabinet experience.

## 🎮 Standard Arcade Layout

### Physical Controls
```
    [🕹️ 8-Way Joystick]

[1] [2] [3]
[4] [5] [6]

[START]  [SELECT]
```

### Button Layout
- **Joystick**: 8-way directional movement
- **Button 1**: Primary action (Select/Confirm)
- **Button 2**: Secondary action (Cancel/Back)
- **Button 3**: Quick actions (New Puzzle)
- **Button 4**: Mode switching (Pokédex)
- **Button 5**: Settings (Difficulty)
- **Button 6**: Grid options (Grid Size)
- **Start**: Main menu / Pause
- **Select**: Options / Help

## 📱 Keyboard Mapping (Development/Testing)

For development and testing on PC:

| Keyboard Key | Arcade Control | Function |
|--------------|----------------|----------|
| **Arrow Keys** | Joystick | Navigate grid/menus |
| **WASD** | Joystick (Alt) | Navigate grid/menus |
| **Space** | Button 1 | Select/Confirm |
| **Enter** | Button 1 (Alt) | Select/Confirm |
| **Escape** | Button 2 | Cancel/Back |
| **R** | Button 3 | New Random Puzzle |
| **P** | Button 4 | Toggle Pokédex |
| **D** | Button 5 | Cycle Difficulty |
| **G** | Button 6 | Cycle Grid Size |
| **Tab** | Start | Main Menu |
| **F1** | Select | Help/Controls |

## 🎯 Control Contexts

### Main Menu
| Control | Action |
|---------|--------|
| **Joystick ↑↓** | Navigate menu options |
| **Button 1** | Select menu item |
| **Button 2** | Exit game |
| **Button 3** | Quick start (random puzzle) |
| **Button 4** | Open Pokédex |
| **Button 5** | Difficulty settings |
| **Button 6** | Grid size settings |

### Puzzle Game
| Control | Action |
|---------|--------|
| **Joystick ↑↓←→** | Move cursor in grid |
| **Button 1** | Select Pokemon for cell |
| **Button 2** | Clear cell / Go back |
| **Button 3** | Generate new puzzle |
| **Button 4** | Open Pokédex browser |
| **Button 5** | Cycle difficulty (new puzzle) |
| **Button 6** | Cycle grid size (new puzzle) |
| **Start** | Pause / Main menu |

### Pokemon Selection
| Control | Action |
|---------|--------|
| **Joystick ↑↓** | Browse Pokemon list |
| **Joystick ←→** | Page up/down (10 Pokemon) |
| **Button 1** | Select Pokemon |
| **Button 2** | Cancel selection |
| **Button 3** | Random Pokemon |
| **Button 4** | Filter by type |
| **Button 5** | Filter by region |
| **Button 6** | Clear filters |

### Pokédex Browser
| Control | Action |
|---------|--------|
| **Joystick ↑↓** | Browse Pokemon list |
| **Joystick ←→** | Switch between list/details |
| **Button 1** | View Pokemon details |
| **Button 2** | Return to previous screen |
| **Button 3** | Random Pokemon |
| **Button 4** | Filter by type |
| **Button 5** | Filter by generation |
| **Button 6** | Filter by region |

## ⚙️ Settings & Configuration

### Difficulty Selection
| Control | Action |
|---------|--------|
| **Joystick ←→** | Easy ↔ Medium ↔ Hard |
| **Button 1** | Confirm difficulty |
| **Button 2** | Cancel |

**Difficulty Levels:**
- **Easy**: Types and basic evolution stages only
- **Medium**: Types, regions, generations, legendary status
- **Hard**: All constraints including rare categories

### Grid Size Selection  
| Control | Action |
|---------|--------|
| **Joystick ←→** | 2x2 ↔ 3x3 ↔ 4x4 |
| **Button 1** | Confirm grid size |
| **Button 2** | Cancel |

**Grid Sizes:**
- **2x2**: Quick puzzles (4 cells)
- **3x3**: Standard complexity (9 cells)  
- **4x4**: Advanced challenge (16 cells)

## 🎮 Advanced Controls

### Combo Actions
- **Start + Button 1**: Quick restart current puzzle
- **Start + Button 2**: Return to main menu
- **Start + Button 3**: Generate puzzle with current settings
- **Select + Button 1**: Show controls help
- **Select + Button 2**: Show game statistics

### Hidden Features
- **Up, Up, Down, Down, Left, Right, Left, Right, B1, B2**: Konami code (unlock all Pokemon)
- **Hold Button 5 + Button 6**: Developer mode (show puzzle solution)
- **Start + Select**: Reset all settings to default

## 🕹️ Joystick Behavior

### Movement Sensitivity
- **Single tap**: Move one position
- **Hold**: Continuous movement with acceleration
- **Double tap**: Quick jump (in lists)

### Deadzone Configuration
- **Center deadzone**: 0.2 (prevents accidental movement)
- **Edge sensitivity**: 0.8 (ensures reliable direction detection)

## 🔧 Customization

### Button Remapping (Future Feature)
The game will support button remapping through configuration files:

```ini
# pokedoku-controls.cfg
[buttons]
select=0        # Button 1
cancel=1        # Button 2  
new_puzzle=2    # Button 3
pokedex=3       # Button 4
difficulty=4    # Button 5
grid_size=5     # Button 6

[joystick]
deadzone=0.2
sensitivity=0.8
```

## 🎪 Attract Mode Controls

When the game is idle, it enters attract mode showing automated gameplay:

| Control | Action |
|---------|--------|
| **Any button** | Exit attract mode |
| **Any joystick** | Exit attract mode |
| **Coin** | Add credit (if coin system enabled) |

## 🆘 Emergency Controls

### Force Quit
- **Hold Start + Select + Button 1 + Button 2** for 3 seconds

### Reset to Menu
- **Start + Button 2** (from any screen)

### Audio Toggle
- **Select + Button 5** (mute/unmute)

## 📊 Control Feedback

### Visual Indicators
- **Selected buttons**: Highlighted with different colors
- **Available actions**: Button prompts at bottom of screen
- **Invalid actions**: Red flash or error sound

### Haptic Feedback
- **Selection**: Light vibration (if controller supports)
- **Confirmation**: Medium vibration
- **Error**: Strong vibration pattern

## 🎯 Accessibility

### One-Handed Play
- **Button 1 only**: Navigate with joystick, confirm with Button 1
- **Auto-advance**: Automatically move to next logical position

### Simplified Controls
- **Easy mode**: Only Button 1 and joystick needed
- **Auto-select**: Highlight best Pokemon matches automatically

## 🏆 Pro Tips

### Efficient Navigation
1. **Use joystick diagonals** for faster grid movement
2. **Double-tap directions** for quick list scrolling
3. **Hold Button 3** for rapid puzzle generation
4. **Button 4 + directions** for quick type filtering

### Speed Play
1. **Learn button positions** for muscle memory
2. **Use combo actions** for faster menu navigation
3. **Pre-plan moves** while Pokemon selector loads
4. **Master the constraint patterns** for quicker solving

---

**Note**: All controls are configurable through the Batocera system settings or by editing the game's configuration files directly.
