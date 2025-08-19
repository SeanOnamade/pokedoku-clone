@echo off
REM Pokédoku Arcade ROM Build Script for Windows
REM Builds the arcade ROM for local testing

echo 🎮 Pokédoku Arcade ROM Build Script (Windows)
echo ==========================================

set PROJECT_ROOT=%~dp0..
set BUILD_DIR=%PROJECT_ROOT%\build
set BUILD_TYPE=%1
if "%BUILD_TYPE%"=="" set BUILD_TYPE=Release

echo 📁 Project root: %PROJECT_ROOT%
echo 🔨 Build type: %BUILD_TYPE%

REM Check if CMake is installed
where cmake >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ CMake not found. Please install CMake and add it to PATH
    echo    Download from: https://cmake.org/download/
    pause
    exit /b 1
)

REM Check if Node.js is installed
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js not found. Please install Node.js
    echo    Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo 📊 Extracting Pokemon data...
cd /d "%PROJECT_ROOT%"
node scripts/extract-pokemon-data.js
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Failed to extract Pokemon data
    pause
    exit /b 1
)

echo ✅ Pokemon data extracted successfully

echo 🔨 Building for Windows...
if not exist "%BUILD_DIR%" mkdir "%BUILD_DIR%"
cd /d "%BUILD_DIR%"

REM Configure with CMake
cmake -DCMAKE_BUILD_TYPE=%BUILD_TYPE% ..
if %ERRORLEVEL% NEQ 0 (
    echo ❌ CMake configuration failed
    echo    Make sure you have SDL2 development libraries installed
    echo    For Windows, you might need to:
    echo    1. Download SDL2 development libraries
    echo    2. Set SDL2_DIR environment variable
    echo    3. Or use vcpkg: vcpkg install sdl2 sdl2-image sdl2-mixer sdl2-ttf
    pause
    exit /b 1
)

REM Build
cmake --build . --config %BUILD_TYPE%
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Build failed
    pause
    exit /b 1
)

if exist "PokedokuArcade.exe" (
    echo ✅ Windows build successful!
    echo 📁 Executable: %BUILD_DIR%\PokedokuArcade.exe
    echo.
    echo 🎮 To run the game:
    echo    cd "%BUILD_DIR%"
    echo    PokedokuArcade.exe
) else if exist "Debug\PokedokuArcade.exe" (
    echo ✅ Windows build successful!
    echo 📁 Executable: %BUILD_DIR%\Debug\PokedokuArcade.exe
    echo.
    echo 🎮 To run the game:
    echo    cd "%BUILD_DIR%\Debug"
    echo    PokedokuArcade.exe
) else if exist "Release\PokedokuArcade.exe" (
    echo ✅ Windows build successful!
    echo 📁 Executable: %BUILD_DIR%\Release\PokedokuArcade.exe
    echo.
    echo 🎮 To run the game:
    echo    cd "%BUILD_DIR%\Release"
    echo    PokedokuArcade.exe
) else (
    echo ❌ Build completed but executable not found
    echo    Check the build output above for errors
)

echo.
echo 🎉 Build script completed!
pause
