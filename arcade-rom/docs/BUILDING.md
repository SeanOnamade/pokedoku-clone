# 🔨 Building Pokédoku Arcade ROM

This guide covers how to build the Pokédoku Arcade ROM for different platforms.

## 📋 Prerequisites

### Required Dependencies
- **CMake** 3.16 or higher
- **GCC/Clang** with C++17 support
- **SDL2** development libraries
- **Node.js** (for data extraction scripts)
- **Git** (for version control)

### SDL2 Libraries
You need the following SDL2 packages:
- `libsdl2-dev`
- `libsdl2-image-dev`
- `libsdl2-mixer-dev`
- `libsdl2-ttf-dev`

## 🐧 Linux Build (Native)

### Ubuntu/Debian
```bash
# Install dependencies
sudo apt update
sudo apt install build-essential cmake git nodejs npm
sudo apt install libsdl2-dev libsdl2-image-dev libsdl2-mixer-dev libsdl2-ttf-dev

# Install Node.js dependencies
cd pokedoku-clone
npm install  # For the data extraction script

# Build the arcade ROM
cd arcade-rom
mkdir build && cd build
cmake ..
make -j$(nproc)
```

### Fedora/RHEL
```bash
# Install dependencies
sudo dnf install gcc-c++ cmake git nodejs npm
sudo dnf install SDL2-devel SDL2_image-devel SDL2_mixer-devel SDL2_ttf-devel

# Build steps same as Ubuntu
```

## 🥧 Raspberry Pi 5 Build (Cross-compilation)

### Set Up Cross-compilation Toolchain
```bash
# Install cross-compilation tools
sudo apt install gcc-aarch64-linux-gnu g++-aarch64-linux-gnu

# Download Raspberry Pi OS SDK (optional, for system libraries)
# This step is optional but recommended for better compatibility
```

### Cross-compile for ARM64
```bash
cd arcade-rom
mkdir build-arm64 && cd build-arm64

# Configure for ARM64 cross-compilation
cmake -DCMAKE_TOOLCHAIN_FILE=../cmake/arm64-toolchain.cmake \
      -DCMAKE_BUILD_TYPE=Release \
      ..

make -j$(nproc)
```

### ARM64 Toolchain File
Create `cmake/arm64-toolchain.cmake`:
```cmake
set(CMAKE_SYSTEM_NAME Linux)
set(CMAKE_SYSTEM_PROCESSOR aarch64)

set(CMAKE_C_COMPILER aarch64-linux-gnu-gcc)
set(CMAKE_CXX_COMPILER aarch64-linux-gnu-g++)

set(CMAKE_FIND_ROOT_PATH /usr/aarch64-linux-gnu)
set(CMAKE_FIND_ROOT_PATH_MODE_PROGRAM NEVER)
set(CMAKE_FIND_ROOT_PATH_MODE_LIBRARY ONLY)
set(CMAKE_FIND_ROOT_PATH_MODE_INCLUDE ONLY)
```

## 🪟 Windows Build (MinGW)

### Using MSYS2
```bash
# Install MSYS2 from https://www.msys2.org/
# Then in MSYS2 terminal:

pacman -S mingw-w64-x86_64-toolchain
pacman -S mingw-w64-x86_64-cmake
pacman -S mingw-w64-x86_64-SDL2
pacman -S mingw-w64-x86_64-SDL2_image
pacman -S mingw-w64-x86_64-SDL2_mixer
pacman -S mingw-w64-x86_64-SDL2_ttf

# Build
cd arcade-rom
mkdir build && cd build
cmake -G "MinGW Makefiles" ..
mingw32-make -j4
```

## 🔧 Build Configuration Options

### Debug Build
```bash
cmake -DCMAKE_BUILD_TYPE=Debug ..
make
```

### Release Build (Optimized)
```bash
cmake -DCMAKE_BUILD_TYPE=Release ..
make
```

### Custom Options
```bash
# Disable audio (if SDL2_mixer unavailable)
cmake -DENABLE_AUDIO=OFF ..

# Static linking (for distribution)
cmake -DSTATIC_LINKING=ON ..

# Custom install prefix
cmake -DCMAKE_INSTALL_PREFIX=/opt/pokedoku-arcade ..
```

## 📊 Data Extraction

Before building, you need to extract Pokemon data from the main project's Supabase database:

```bash
# From the main pokedoku-clone directory
cd arcade-rom
node scripts/extract-pokemon-data.js
```

This will create:
- `data/pokemon.json` (for debugging)
- `data/pokemon_data.h` (C++ header)
- `data/pokemon_data.cpp` (C++ source)

## 🚀 Build Scripts

### Quick Build Script
Create `scripts/build.sh`:
```bash
#!/bin/bash
set -e

echo "🎮 Building Pokédoku Arcade ROM"

# Extract data
echo "📊 Extracting Pokemon data..."
node scripts/extract-pokemon-data.js

# Configure
echo "⚙️ Configuring build..."
mkdir -p build
cd build
cmake -DCMAKE_BUILD_TYPE=Release ..

# Build
echo "🔨 Compiling..."
make -j$(nproc)

echo "✅ Build complete! Executable: build/PokedokuArcade"
```

### Cross-compilation Script
Create `scripts/build-arm64.sh`:
```bash
#!/bin/bash
set -e

echo "🥧 Cross-compiling for Raspberry Pi 5"

# Extract data
node scripts/extract-pokemon-data.js

# Configure for ARM64
mkdir -p build-arm64
cd build-arm64
cmake -DCMAKE_TOOLCHAIN_FILE=../cmake/arm64-toolchain.cmake \
      -DCMAKE_BUILD_TYPE=Release \
      ..

# Build
make -j$(nproc)

echo "✅ ARM64 build complete! Executable: build-arm64/PokedokuArcade"
```

## 🧪 Testing the Build

### Local Testing
```bash
# Run locally (after native build)
cd build
./PokedokuArcade

# Test with different options
./PokedokuArcade --fullscreen
./PokedokuArcade --debug
```

### ARM64 Testing
```bash
# Copy to Raspberry Pi and test
scp build-arm64/PokedokuArcade pi@raspberrypi:~/
ssh pi@raspberrypi
./PokedokuArcade
```

## 🐛 Troubleshooting

### Common Issues

**SDL2 not found:**
```bash
# Make sure pkg-config can find SDL2
pkg-config --cflags --libs sdl2
```

**Pokemon data missing:**
```bash
# Run data extraction manually
cd arcade-rom
node scripts/extract-pokemon-data.js
```

**Cross-compilation fails:**
```bash
# Install ARM64 SDL2 libraries
sudo apt install libsdl2-dev:arm64
```

**Permission denied:**
```bash
# Make scripts executable
chmod +x scripts/*.sh
```

## 📦 Packaging for Distribution

### Create Portable Package
```bash
# After successful build
mkdir -p dist/pokedoku-arcade
cp build/PokedokuArcade dist/pokedoku-arcade/
cp -r assets/ dist/pokedoku-arcade/
cp README.md dist/pokedoku-arcade/

# Create archive
tar -czf pokedoku-arcade-linux-x64.tar.gz -C dist pokedoku-arcade
```

### Static Linking (No Dependencies)
```bash
cmake -DSTATIC_LINKING=ON -DCMAKE_BUILD_TYPE=Release ..
make
```

This creates a single executable with no external dependencies (except system libraries).

## 🎯 Next Steps

After successful build:
1. Test the executable locally
2. Copy to target arcade system (Raspberry Pi)
3. Configure Batocera to recognize the game
4. Test with actual arcade controls

See [DEPLOYMENT.md](DEPLOYMENT.md) for installation instructions.
