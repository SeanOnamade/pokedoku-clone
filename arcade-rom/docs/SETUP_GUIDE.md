# 🚀 Pokédoku Arcade ROM - Complete Setup Guide

This guide will walk you through setting up the development environment and compiling the Pokédoku Arcade ROM for both local testing and Raspberry Pi deployment.

## 📋 Prerequisites

### Required Software
- **CMake 3.16+** - Build system generator
- **GCC/Clang** - C++ compiler with C++17 support
- **Node.js & npm** - For Pokemon data extraction
- **Git** - Version control (you already have this)

### Required Libraries (SDL2)
- **SDL2** - Core graphics and input
- **SDL2_image** - Image loading support
- **SDL2_mixer** - Audio mixing and effects
- **SDL2_ttf** - TrueType font rendering

## 🖥️ Platform-Specific Setup

### Windows (Your Current System)

#### Option 1: Using vcpkg (Recommended)
```powershell
# Install vcpkg (Microsoft's C++ package manager)
git clone https://github.com/Microsoft/vcpkg.git
cd vcpkg
.\bootstrap-vcpkg.bat

# Install SDL2 libraries
.\vcpkg install sdl2 sdl2-image sdl2-mixer sdl2-ttf

# Integrate with Visual Studio/CMake
.\vcpkg integrate install
```

Then build with:
```cmd
cd arcade-rom
scripts\build.bat
```

#### Option 2: Manual SDL2 Installation
1. **Download SDL2 Development Libraries**:
   - [SDL2](https://www.libsdl.org/download-2.0.php) - Get "Development Libraries" for Visual C++
   - [SDL2_image](https://www.libsdl.org/projects/SDL_image/) 
   - [SDL2_mixer](https://www.libsdl.org/projects/SDL_mixer/)
   - [SDL2_ttf](https://www.libsdl.org/projects/SDL_ttf/)

2. **Extract to a common directory**:
   ```
   C:\SDL2\
   ├── SDL2-2.x.x\
   ├── SDL2_image-2.x.x\
   ├── SDL2_mixer-2.x.x\
   └── SDL2_ttf-2.x.x\
   ```

3. **Set Environment Variables**:
   ```cmd
   set SDL2_DIR=C:\SDL2\SDL2-2.x.x
   set SDL2_IMAGE_DIR=C:\SDL2\SDL2_image-2.x.x
   set SDL2_MIXER_DIR=C:\SDL2\SDL2_mixer-2.x.x
   set SDL2_TTF_DIR=C:\SDL2\SDL2_ttf-2.x.x
   ```

### Linux (For ARM64 Cross-Compilation)

#### Ubuntu/Debian
```bash
# Install build tools
sudo apt update
sudo apt install build-essential cmake git nodejs npm

# Install SDL2 development libraries
sudo apt install libsdl2-dev libsdl2-image-dev libsdl2-mixer-dev libsdl2-ttf-dev

# For ARM64 cross-compilation
sudo apt install gcc-aarch64-linux-gnu g++-aarch64-linux-gnu
```

#### Fedora/RHEL
```bash
# Install build tools
sudo dnf install gcc-c++ cmake git nodejs npm

# Install SDL2 development libraries
sudo dnf install SDL2-devel SDL2_image-devel SDL2_mixer-devel SDL2_ttf-devel

# For ARM64 cross-compilation
sudo dnf install gcc-aarch64-linux-gnu g++-aarch64-linux-gnu
```

### macOS
```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install dependencies
brew install cmake git node npm
brew install sdl2 sdl2_image sdl2_mixer sdl2_ttf
```

## 🔨 Building the ROM

### Automated Build (Recommended)

#### Linux/macOS:
```bash
cd arcade-rom
chmod +x scripts/build.sh
./scripts/build.sh
```

#### Windows:
```cmd
cd arcade-rom
scripts\build.bat
```

### Manual Build Process

#### 1. Extract Pokemon Data
```bash
cd arcade-rom
node scripts/extract-pokemon-data.js
```

This should output:
```
✅ Successfully extracted 1177 Pokemon
✅ Generated C++ header and source files
```

#### 2. Configure Build
```bash
mkdir build
cd build
cmake -DCMAKE_BUILD_TYPE=Release ..
```

#### 3. Compile
```bash
# Linux/macOS
make -j$(nproc)

# Windows (if using MinGW)
mingw32-make -j4

# Windows (if using Visual Studio)
cmake --build . --config Release
```

#### 4. Test Local Build
```bash
# Linux/macOS
./PokedokuArcade

# Windows
PokedokuArcade.exe
# or
Release\PokedokuArcade.exe
```

### Cross-Compilation for Raspberry Pi 5

```bash
# Create ARM64 build directory
mkdir build-arm64
cd build-arm64

# Configure for ARM64
cmake -DCMAKE_TOOLCHAIN_FILE=../cmake/arm64-toolchain.cmake \
      -DCMAKE_BUILD_TYPE=Release \
      ..

# Build
make -j$(nproc)
```

## 🎮 Testing Your Build

### Local Testing
1. **Run the executable**:
   ```bash
   ./build/PokedokuArcade
   ```

2. **Test controls**:
   - **Arrow Keys/WASD**: Navigate
   - **Space/Enter**: Select
   - **Escape**: Back/Cancel
   - **R**: New puzzle
   - **P**: Pokédex (placeholder)

3. **Verify Pokemon data**:
   - Should show "1177 Pokemon loaded" in console
   - Puzzle generation should work without errors
   - All constraint types should validate correctly

### Expected Output
```
🎮 Pokédoku Arcade ROM v1.0.0
=================================
✅ Pokédoku Arcade initialized successfully!
📊 Pokemon Database: 1177 entries loaded
🚀 Starting game loop...
```

## 📦 Deployment to Batocera

### 1. Create Deployment Package
```bash
cd arcade-rom
./scripts/build.sh package
```

This creates:
- `deploy/pokedoku-arcade/` - Game folder
- `deploy/pokedoku-arcade.port` - Batocera configuration

### 2. Copy to Raspberry Pi
```bash
# Copy game folder
scp -r deploy/pokedoku-arcade root@batocera.local:/userdata/roms/ports/

# Copy port configuration
scp deploy/pokedoku-arcade.port root@batocera.local:/userdata/roms/ports/

# Or via network drive (if accessible)
cp -r deploy/pokedoku-arcade /path/to/batocera/roms/ports/
cp deploy/pokedoku-arcade.port /path/to/batocera/roms/ports/
```

### 3. Restart Batocera
- Restart EmulationStation on the Raspberry Pi
- Navigate to "Ports" section
- "Pokédoku Arcade" should appear in the list

## 🐛 Troubleshooting

### Common Issues

#### "CMake not found"
- **Windows**: Install CMake from [cmake.org](https://cmake.org/download/)
- **Linux**: `sudo apt install cmake` or equivalent
- **macOS**: `brew install cmake`

#### "SDL2 not found"
- **Windows**: Check SDL2_DIR environment variable points to correct path
- **Linux**: Install `libsdl2-dev` package
- **macOS**: `brew install sdl2`

#### "Pokemon data extraction failed"
- Check that `.env.local` exists in main project root
- Verify Supabase credentials are correct
- Ensure Node.js dependencies are installed (`npm install` in main project)

#### "No Pokemon data found"
- Re-run: `node scripts/extract-pokemon-data.js`
- Check that `data/pokemon_data.cpp` was created
- Verify file contains `POKEMON_COUNT = 1177`

#### "Executable crashes on startup"
- Check console output for error messages
- Verify all SDL2 libraries are properly installed
- Try running with `--debug` flag if available

#### "Controls don't work"
- Test with keyboard first (Arrow keys, Space, Escape)
- For joystick issues, check SDL2 joystick detection
- Verify arcade cabinet controls are properly mapped

### Build Warnings/Errors

#### "undefined reference to SDL_*"
- SDL2 libraries not properly linked
- Check CMake configuration and SDL2 installation

#### "pokemon_data.h: No such file"
- Run Pokemon data extraction first: `node scripts/extract-pokemon-data.js`

#### "Cross-compilation failed"
- Install ARM64 cross-compilation tools
- Verify toolchain file exists: `cmake/arm64-toolchain.cmake`

## 📊 Performance Optimization

### Release Build Settings
```bash
cmake -DCMAKE_BUILD_TYPE=Release \
      -DCMAKE_CXX_FLAGS="-O3 -DNDEBUG" \
      ..
```

### Memory Usage
- **Typical RAM usage**: ~50MB (includes all Pokemon data)
- **ROM size**: ~10-20MB executable
- **Asset storage**: Additional space for sprites/sounds if added

### Frame Rate
- **Target**: 60 FPS
- **Resolution**: 640x480 (arcade standard)
- **V-Sync**: Enabled by default

## 🎯 Next Steps

Once you have a working build:

1. **Test thoroughly** with different grid sizes and difficulties
2. **Verify Pokemon constraint validation** works correctly
3. **Test arcade controls** if available
4. **Deploy to Benjamin's arcade** system
5. **Gather feedback** and iterate

## 📞 Support

If you encounter issues:

1. **Check the console output** for error messages
2. **Verify all prerequisites** are installed correctly
3. **Try the automated build scripts** first
4. **Test with a simple SDL2 example** to verify SDL2 installation
5. **Check that Pokemon data extraction** completed successfully

The most common issue is SDL2 library installation/configuration, so focus there first if you encounter build problems.

---

**Ready to build your arcade ROM!** 🚀🎮
