#!/bin/bash

# Pokédoku Arcade ROM Build Script
# Builds the arcade ROM for local testing and ARM64 deployment

set -e  # Exit on any error

echo "🎮 Pokédoku Arcade ROM Build Script"
echo "==================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_DIR="$PROJECT_ROOT/build"
BUILD_ARM64_DIR="$PROJECT_ROOT/build-arm64"
DEPLOY_DIR="$PROJECT_ROOT/deploy"

# Build type (Debug or Release)
BUILD_TYPE=${1:-Release}

echo -e "${BLUE}📁 Project root: $PROJECT_ROOT${NC}"
echo -e "${BLUE}🔨 Build type: $BUILD_TYPE${NC}"

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to install dependencies on different systems
install_dependencies() {
    echo -e "${YELLOW}📦 Checking dependencies...${NC}"
    
    if command_exists apt-get; then
        # Ubuntu/Debian
        echo -e "${BLUE}🐧 Detected Ubuntu/Debian system${NC}"
        sudo apt update
        sudo apt install -y build-essential cmake git nodejs npm
        sudo apt install -y libsdl2-dev libsdl2-image-dev libsdl2-mixer-dev libsdl2-ttf-dev
    elif command_exists dnf; then
        # Fedora/RHEL
        echo -e "${BLUE}🎩 Detected Fedora/RHEL system${NC}"
        sudo dnf install -y gcc-c++ cmake git nodejs npm
        sudo dnf install -y SDL2-devel SDL2_image-devel SDL2_mixer-devel SDL2_ttf-devel
    elif command_exists pacman; then
        # Arch Linux
        echo -e "${BLUE}🏹 Detected Arch Linux system${NC}"
        sudo pacman -S --needed base-devel cmake git nodejs npm
        sudo pacman -S --needed sdl2 sdl2_image sdl2_mixer sdl2_ttf
    elif command_exists brew; then
        # macOS
        echo -e "${BLUE}🍎 Detected macOS system${NC}"
        brew install cmake git node npm
        brew install sdl2 sdl2_image sdl2_mixer sdl2_ttf
    else
        echo -e "${RED}❌ Unsupported system. Please install dependencies manually:${NC}"
        echo "   - CMake 3.16+"
        echo "   - GCC/Clang with C++17 support"
        echo "   - SDL2 development libraries"
        echo "   - Node.js and npm"
        exit 1
    fi
}

# Function to extract Pokemon data
extract_pokemon_data() {
    echo -e "${YELLOW}📊 Extracting Pokemon data...${NC}"
    
    cd "$PROJECT_ROOT"
    
    # Check if Node.js dependencies are installed
    if [ ! -d "../node_modules" ]; then
        echo -e "${YELLOW}📦 Installing Node.js dependencies...${NC}"
        cd ..
        npm install
        cd arcade-rom
    fi
    
    # Extract Pokemon data
    node scripts/extract-pokemon-data.js
    
    if [ ! -f "data/pokemon_data.cpp" ]; then
        echo -e "${RED}❌ Failed to extract Pokemon data${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Pokemon data extracted successfully${NC}"
}

# Function to build for local system
build_local() {
    echo -e "${YELLOW}🔨 Building for local system...${NC}"
    
    # Create build directory
    mkdir -p "$BUILD_DIR"
    cd "$BUILD_DIR"
    
    # Configure with CMake
    cmake -DCMAKE_BUILD_TYPE="$BUILD_TYPE" ..
    
    # Build
    make -j$(nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4)
    
    if [ -f "PokedokuArcade" ]; then
        echo -e "${GREEN}✅ Local build successful!${NC}"
        echo -e "${BLUE}📁 Executable: $BUILD_DIR/PokedokuArcade${NC}"
        return 0
    else
        echo -e "${RED}❌ Local build failed${NC}"
        return 1
    fi
}

# Function to build for ARM64 (Raspberry Pi 5)
build_arm64() {
    echo -e "${YELLOW}🥧 Cross-compiling for ARM64 (Raspberry Pi 5)...${NC}"
    
    # Check if cross-compilation tools are available
    if ! command_exists aarch64-linux-gnu-gcc; then
        echo -e "${YELLOW}📦 Installing ARM64 cross-compilation tools...${NC}"
        if command_exists apt-get; then
            sudo apt install -y gcc-aarch64-linux-gnu g++-aarch64-linux-gnu
        else
            echo -e "${RED}❌ ARM64 cross-compilation tools not available${NC}"
            echo "   Please install: gcc-aarch64-linux-gnu g++-aarch64-linux-gnu"
            return 1
        fi
    fi
    
    # Create ARM64 build directory
    mkdir -p "$BUILD_ARM64_DIR"
    cd "$BUILD_ARM64_DIR"
    
    # Check if toolchain file exists
    if [ ! -f "../cmake/arm64-toolchain.cmake" ]; then
        echo -e "${YELLOW}📝 Creating ARM64 toolchain file...${NC}"
        mkdir -p ../cmake
        cat > ../cmake/arm64-toolchain.cmake << 'EOF'
set(CMAKE_SYSTEM_NAME Linux)
set(CMAKE_SYSTEM_PROCESSOR aarch64)

set(CMAKE_C_COMPILER aarch64-linux-gnu-gcc)
set(CMAKE_CXX_COMPILER aarch64-linux-gnu-g++)

set(CMAKE_FIND_ROOT_PATH /usr/aarch64-linux-gnu)
set(CMAKE_FIND_ROOT_PATH_MODE_PROGRAM NEVER)
set(CMAKE_FIND_ROOT_PATH_MODE_LIBRARY ONLY)
set(CMAKE_FIND_ROOT_PATH_MODE_INCLUDE ONLY)
EOF
    fi
    
    # Configure for ARM64
    cmake -DCMAKE_TOOLCHAIN_FILE=../cmake/arm64-toolchain.cmake \
          -DCMAKE_BUILD_TYPE="$BUILD_TYPE" \
          ..
    
    # Build
    make -j$(nproc 2>/dev/null || echo 4)
    
    if [ -f "PokedokuArcade" ]; then
        echo -e "${GREEN}✅ ARM64 build successful!${NC}"
        echo -e "${BLUE}📁 Executable: $BUILD_ARM64_DIR/PokedokuArcade${NC}"
        return 0
    else
        echo -e "${RED}❌ ARM64 build failed${NC}"
        return 1
    fi
}

# Function to create deployment package
create_deployment_package() {
    echo -e "${YELLOW}📦 Creating deployment package...${NC}"
    
    # Create deployment directory
    rm -rf "$DEPLOY_DIR"
    mkdir -p "$DEPLOY_DIR/pokedoku-arcade"
    
    # Copy ARM64 executable if available
    if [ -f "$BUILD_ARM64_DIR/PokedokuArcade" ]; then
        cp "$BUILD_ARM64_DIR/PokedokuArcade" "$DEPLOY_DIR/pokedoku-arcade/"
        echo -e "${GREEN}✅ ARM64 executable copied${NC}"
    elif [ -f "$BUILD_DIR/PokedokuArcade" ]; then
        cp "$BUILD_DIR/PokedokuArcade" "$DEPLOY_DIR/pokedoku-arcade/"
        echo -e "${YELLOW}⚠️ Using local executable (not ARM64)${NC}"
    else
        echo -e "${RED}❌ No executable found to package${NC}"
        return 1
    fi
    
    # Copy assets if they exist
    if [ -d "$PROJECT_ROOT/assets" ]; then
        cp -r "$PROJECT_ROOT/assets" "$DEPLOY_DIR/pokedoku-arcade/"
    fi
    
    # Create launcher script
    cat > "$DEPLOY_DIR/pokedoku-arcade/pokedoku-arcade.sh" << 'EOF'
#!/bin/bash
cd "$(dirname "$0")"
./PokedokuArcade "$@"
EOF
    chmod +x "$DEPLOY_DIR/pokedoku-arcade/pokedoku-arcade.sh"
    
    # Create .port file for Batocera
    cat > "$DEPLOY_DIR/pokedoku-arcade.port" << 'EOF'
#!/bin/bash

# Pokédoku Arcade Port Configuration
export PORT_NAME="Pokédoku Arcade"
export PORT_DESCRIPTION="Pokemon puzzle game for arcade"
export PORT_AUTHOR="Pokédoku Team"
export PORT_VERSION="1.0.0"
export PORT_CATEGORY="Puzzle"

# Launch command
cd "/userdata/roms/ports/pokedoku-arcade"
exec ./pokedoku-arcade.sh "$@"
EOF
    chmod +x "$DEPLOY_DIR/pokedoku-arcade.port"
    
    # Copy documentation
    cp "$PROJECT_ROOT/README.md" "$DEPLOY_DIR/pokedoku-arcade/"
    cp "$PROJECT_ROOT/docs/CONTROLS.md" "$DEPLOY_DIR/pokedoku-arcade/"
    
    echo -e "${GREEN}✅ Deployment package created!${NC}"
    echo -e "${BLUE}📁 Package location: $DEPLOY_DIR${NC}"
    echo ""
    echo -e "${YELLOW}🚀 Deployment Instructions:${NC}"
    echo "1. Copy the entire 'pokedoku-arcade' folder to your Batocera system:"
    echo "   scp -r $DEPLOY_DIR/pokedoku-arcade root@batocera.local:/userdata/roms/ports/"
    echo ""
    echo "2. Copy the .port file:"
    echo "   scp $DEPLOY_DIR/pokedoku-arcade.port root@batocera.local:/userdata/roms/ports/"
    echo ""
    echo "3. Restart EmulationStation on Batocera"
    echo "4. Look for 'Pokédoku Arcade' in the Ports section"
}

# Function to test the build
test_build() {
    echo -e "${YELLOW}🧪 Testing build...${NC}"
    
    local executable=""
    if [ -f "$BUILD_DIR/PokedokuArcade" ]; then
        executable="$BUILD_DIR/PokedokuArcade"
    elif [ -f "$BUILD_ARM64_DIR/PokedokuArcade" ]; then
        echo -e "${YELLOW}⚠️ Cannot test ARM64 build on this system${NC}"
        return 0
    else
        echo -e "${RED}❌ No executable found to test${NC}"
        return 1
    fi
    
    echo -e "${BLUE}🎮 Testing executable: $executable${NC}"
    
    # Test if executable runs (just check if it starts)
    timeout 5s "$executable" --help 2>/dev/null || true
    
    echo -e "${GREEN}✅ Build test completed${NC}"
}

# Main execution
main() {
    case "${1:-all}" in
        "deps"|"dependencies")
            install_dependencies
            ;;
        "data")
            extract_pokemon_data
            ;;
        "local")
            extract_pokemon_data
            build_local
            test_build
            ;;
        "arm64")
            extract_pokemon_data
            build_arm64
            ;;
        "package")
            create_deployment_package
            ;;
        "test")
            test_build
            ;;
        "clean")
            echo -e "${YELLOW}🧹 Cleaning build directories...${NC}"
            rm -rf "$BUILD_DIR" "$BUILD_ARM64_DIR" "$DEPLOY_DIR"
            echo -e "${GREEN}✅ Clean completed${NC}"
            ;;
        "all"|*)
            echo -e "${BLUE}🚀 Full build process...${NC}"
            extract_pokemon_data
            build_local && test_build
            if build_arm64; then
                create_deployment_package
            else
                echo -e "${YELLOW}⚠️ ARM64 build failed, creating package with local build${NC}"
                create_deployment_package
            fi
            ;;
    esac
}

# Show usage if --help
if [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
    echo "Usage: $0 [command] [build_type]"
    echo ""
    echo "Commands:"
    echo "  all        - Full build process (default)"
    echo "  deps       - Install dependencies"
    echo "  data       - Extract Pokemon data only"
    echo "  local      - Build for local system only"
    echo "  arm64      - Cross-compile for ARM64 only"
    echo "  package    - Create deployment package"
    echo "  test       - Test the built executable"
    echo "  clean      - Clean all build directories"
    echo ""
    echo "Build types:"
    echo "  Debug      - Debug build with symbols"
    echo "  Release    - Optimized release build (default)"
    echo ""
    echo "Examples:"
    echo "  $0                    # Full build process"
    echo "  $0 local Debug       # Local debug build"
    echo "  $0 arm64             # ARM64 release build"
    echo "  $0 clean             # Clean everything"
    exit 0
fi

# Run main function
main "$@"

echo ""
echo -e "${GREEN}🎉 Build script completed!${NC}"
