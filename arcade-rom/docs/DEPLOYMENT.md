# 🚀 Deploying Pokédoku Arcade to Batocera

This guide covers how to deploy the compiled Pokédoku Arcade ROM to a Batocera system running on Raspberry Pi.

## 🎯 Overview

Batocera is a retro gaming Linux distribution that supports various emulators and can run custom games as "Ports". We'll deploy Pokédoku Arcade as a Port, which allows it to appear in the games menu alongside other arcade games.

## 📋 Prerequisites

- **Compiled ARM64 executable** (see [BUILDING.md](BUILDING.md))
- **Raspberry Pi 5** with Batocera installed
- **Network access** to the Raspberry Pi
- **SSH access** (optional but recommended)

## 🌐 Network Setup

### Method 1: Ethernet Connection
1. Connect Raspberry Pi to your router via Ethernet
2. Pi will appear as network drive when connected to same network
3. Access via file manager: `\\batocera` or `smb://batocera.local`

### Method 2: WiFi Connection  
1. Configure WiFi on Batocera system
2. Network drive should still be accessible
3. May need to enable SMB sharing in Batocera settings

### Finding the Network Path
```bash
# From your computer, ping to find the Pi
ping batocera.local

# Or check your router's connected devices
# Look for "batocera" or the Pi's MAC address
```

## 📁 Batocera Directory Structure

Batocera organizes games in the following structure:
```
/userdata/
├── roms/
│   ├── ports/              # Custom games/applications
│   ├── mame/              # MAME ROMs
│   ├── arcade/            # Arcade ROMs
│   └── ...
├── bios/                  # System BIOS files
├── saves/                 # Save states
└── system/                # System configuration
```

## 🎮 Deployment as Port

### Step 1: Prepare Game Files
```bash
# On your development machine
cd arcade-rom

# Create deployment package
mkdir -p deploy/pokedoku-arcade
cp build-arm64/PokedokuArcade deploy/pokedoku-arcade/
cp -r assets/ deploy/pokedoku-arcade/ 2>/dev/null || true
cp README.md deploy/pokedoku-arcade/

# Create launcher script
cat > deploy/pokedoku-arcade/pokedoku-arcade.sh << 'EOF'
#!/bin/bash
cd "$(dirname "$0")"
./PokedokuArcade "$@"
EOF

chmod +x deploy/pokedoku-arcade/pokedoku-arcade.sh
```

### Step 2: Create Port Configuration
Create a `.port` file that tells Batocera how to run your game:

```bash
cat > deploy/pokedoku-arcade.port << 'EOF'
#!/bin/bash

# Pokédoku Arcade Port Configuration
export PORT_NAME="Pokédoku Arcade"
export PORT_DESCRIPTION="Pokemon puzzle game for arcade"
export PORT_AUTHOR="Your Name"
export PORT_VERSION="1.0.0"
export PORT_CATEGORY="Puzzle"

# Launch command
cd "/userdata/roms/ports/pokedoku-arcade"
exec ./pokedoku-arcade.sh "$@"
EOF

chmod +x deploy/pokedoku-arcade.port
```

### Step 3: Copy to Batocera

#### Via Network Drive
```bash
# Mount network drive (Linux)
sudo mkdir -p /mnt/batocera
sudo mount -t cifs //batocera.local/userdata /mnt/batocera -o username=root,password=linux

# Copy files
sudo cp -r deploy/pokedoku-arcade /mnt/batocera/roms/ports/
sudo cp deploy/pokedoku-arcade.port /mnt/batocera/roms/ports/

# Unmount
sudo umount /mnt/batocera
```

#### Via SCP (SSH)
```bash
# Enable SSH on Batocera first
# Then copy files
scp -r deploy/pokedoku-arcade root@batocera.local:/userdata/roms/ports/
scp deploy/pokedoku-arcade.port root@batocera.local:/userdata/roms/ports/
```

#### Via USB Drive
```bash
# Copy to USB drive
cp -r deploy/pokedoku-arcade /media/usb/
cp deploy/pokedoku-arcade.port /media/usb/

# On Batocera, copy from USB to ports directory
# (Use Batocera file manager or SSH)
```

## 🕹️ Batocera Configuration

### Enable Ports in EmulationStation
1. **Restart Batocera** after copying files
2. **Navigate to Ports** section in EmulationStation menu
3. **Pokédoku Arcade** should appear in the list
4. **Launch** to test

### Controller Configuration
Batocera should automatically map your arcade controls, but you can customize:

1. **Main Menu** → **Controller Settings**
2. **Configure Input** for your controller
3. **Map buttons** as needed:
   - **D-Pad**: Grid navigation
   - **A Button**: Select/Confirm  
   - **B Button**: Cancel/Back
   - **X Button**: New Puzzle
   - **Y Button**: Pokédex
   - **L/R Buttons**: Difficulty/Grid Size
   - **Start**: Menu
   - **Select**: Options

### Audio Configuration
```bash
# SSH into Batocera and check audio
ssh root@batocera.local

# Test audio output
aplay /usr/share/sounds/alsa/Front_Left.wav

# If needed, configure audio device in Batocera settings
```

## 🎨 Custom Artwork (Optional)

### Game Icon
Create a 128x128 PNG icon:
```bash
# Create icon (you can use any image editor)
# Save as: pokedoku-arcade/pokedoku-arcade.png
```

### Screenshot/Video
For the game selection screen:
```bash
# Create screenshot: 320x240 or 640x480
# Save as: pokedoku-arcade/pokedoku-arcade-screenshot.png

# Optional: Create video preview
# Save as: pokedoku-arcade/pokedoku-arcade-video.mp4
```

## 🔧 Advanced Configuration

### Custom EmulationStation Entry
Create `pokedoku-arcade.xml` for custom metadata:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<gameList>
    <game>
        <path>./pokedoku-arcade.port</path>
        <name>Pokédoku Arcade</name>
        <desc>A Pokemon-themed puzzle game combining Sudoku-like mechanics with Pokemon knowledge. Generate random puzzles with different grid sizes and difficulty levels.</desc>
        <developer>Your Name</developer>
        <publisher>Homebrew</publisher>
        <genre>Puzzle</genre>
        <players>1</players>
        <rating>0.85</rating>
        <image>./pokedoku-arcade/pokedoku-arcade.png</image>
        <video>./pokedoku-arcade/pokedoku-arcade-video.mp4</video>
    </game>
</gameList>
```

### Performance Optimization
```bash
# SSH into Batocera
ssh root@batocera.local

# Check system resources
htop

# Monitor game performance
cd /userdata/roms/ports/pokedoku-arcade
./PokedokuArcade --debug

# Adjust CPU governor if needed
echo performance > /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor
```

## 🐛 Troubleshooting

### Game Doesn't Appear in Menu
```bash
# Check file permissions
ls -la /userdata/roms/ports/pokedoku-arcade*

# Make sure .port file is executable
chmod +x /userdata/roms/ports/pokedoku-arcade.port

# Restart EmulationStation
systemctl restart emulationstation
```

### Game Won't Launch
```bash
# Test executable directly
ssh root@batocera.local
cd /userdata/roms/ports/pokedoku-arcade
./PokedokuArcade

# Check for missing libraries
ldd ./PokedokuArcade

# Check SDL2 installation
ldconfig -p | grep SDL2
```

### Controller Not Working
```bash
# List input devices
cat /proc/bus/input/devices

# Test joystick
jstest /dev/input/js0

# Check SDL2 controller detection
SDL_JOYSTICK_DEVICE=/dev/input/js0 ./PokedokuArcade
```

### Audio Issues
```bash
# Check audio devices
aplay -l

# Test audio output
speaker-test -c 2

# Check ALSA configuration
cat /proc/asound/cards
```

## 📊 Monitoring & Logs

### Game Logs
```bash
# View game output
cd /userdata/roms/ports/pokedoku-arcade
./PokedokuArcade 2>&1 | tee game.log
```

### System Logs
```bash
# Check system logs
journalctl -f

# Check EmulationStation logs
tail -f /tmp/es_log.txt
```

## 🔄 Updates

### Updating the Game
```bash
# Build new version
cd arcade-rom
./scripts/build-arm64.sh

# Copy new executable
scp build-arm64/PokedokuArcade root@batocera.local:/userdata/roms/ports/pokedoku-arcade/

# Restart if needed
ssh root@batocera.local "systemctl restart emulationstation"
```

### Backup Save Data
```bash
# Backup game saves (if implemented)
scp -r root@batocera.local:/userdata/saves/ports/pokedoku-arcade ./backup/
```

## 🎉 Success!

If everything is working correctly:

1. ✅ **Pokédoku Arcade** appears in Ports menu
2. ✅ **Game launches** without errors  
3. ✅ **Controls respond** properly
4. ✅ **Audio plays** correctly
5. ✅ **Pokemon data loads** (1,150+ Pokemon)
6. ✅ **Puzzles generate** successfully

Your arcade machine now has a custom Pokemon puzzle game! 

## 🎯 Next Steps

- **Test all difficulty levels** and grid sizes
- **Verify controller mapping** for all buttons
- **Check performance** during gameplay
- **Share with friends** and gather feedback
- **Consider adding** high score persistence
- **Document** any custom control schemes

Enjoy your custom arcade Pokemon puzzle experience! 🎮✨
