cmake_minimum_required(VERSION 3.16)
project(PokedokuArcade VERSION 1.0.0 LANGUAGES CXX)

# Set C++ standard
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Build type
if(NOT CMAKE_BUILD_TYPE)
    set(CMAKE_BUILD_TYPE Release)
endif()

# Compiler flags
set(CMAKE_CXX_FLAGS "-Wall -Wextra")
set(CMAKE_CXX_FLAGS_DEBUG "-g -O0")
set(CMAKE_CXX_FLAGS_RELEASE "-O3 -DNDEBUG")

# Find SDL2
find_package(PkgConfig REQUIRED)
pkg_check_modules(SDL2 REQUIRED sdl2)
pkg_check_modules(SDL2_IMAGE REQUIRED SDL2_image)
pkg_check_modules(SDL2_MIXER REQUIRED SDL2_mixer)
pkg_check_modules(SDL2_TTF REQUIRED SDL2_ttf)

# Include directories
include_directories(${SDL2_INCLUDE_DIRS})
include_directories(${CMAKE_SOURCE_DIR}/src)
include_directories(${CMAKE_SOURCE_DIR}/data)

# Source files (only include files that actually exist)
set(SOURCES
    src/main.cpp
    src/puzzle_engine.cpp
    src/graphics.cpp
    src/input.cpp
    src/audio.cpp
    src/game_state.cpp
    src/virtual_keyboard.cpp
    data/pokemon_data.cpp
)

# Create executable
add_executable(${PROJECT_NAME} ${SOURCES})

# Link libraries
target_link_libraries(${PROJECT_NAME} 
    ${SDL2_LIBRARIES}
    ${SDL2_IMAGE_LIBRARIES}
    ${SDL2_MIXER_LIBRARIES}
    ${SDL2_TTF_LIBRARIES}
)

# Compiler flags for SDL2
target_compile_options(${PROJECT_NAME} PRIVATE ${SDL2_CFLAGS_OTHER})

# Install target
install(TARGETS ${PROJECT_NAME} DESTINATION bin)

# Cross-compilation support for ARM64 (Raspberry Pi 5)
if(CMAKE_CROSSCOMPILING)
    message(STATUS "Cross-compiling for ARM64")
    set(CMAKE_FIND_ROOT_PATH_MODE_PROGRAM NEVER)
    set(CMAKE_FIND_ROOT_PATH_MODE_LIBRARY ONLY)
    set(CMAKE_FIND_ROOT_PATH_MODE_INCLUDE ONLY)
endif()

# Custom targets
add_custom_target(extract-data
    COMMAND node ${CMAKE_SOURCE_DIR}/scripts/extract-pokemon-data.js
    WORKING_DIRECTORY ${CMAKE_SOURCE_DIR}
    COMMENT "Extracting Pokemon data from Supabase"
)

add_custom_target(clean-data
    COMMAND ${CMAKE_COMMAND} -E remove -f 
        ${CMAKE_SOURCE_DIR}/data/pokemon.json
        ${CMAKE_SOURCE_DIR}/data/pokemon_data.h
        ${CMAKE_SOURCE_DIR}/data/pokemon_data.cpp
    COMMENT "Cleaning generated data files"
)

# Note: extract-data dependency removed since we commit the generated data files
