#pragma once

#include <gb/gb.h>

typedef struct {
	const char *name;
	UINT8 type_primary;   // 0=Normal,1=Fire,2=Water,3=Grass (limited set)
	UINT8 generation;     // 1..3 (limited set)
} PokemonGB;

extern const PokemonGB POKEMON_GB[];
extern const UINT8 POKEMON_GB_COUNT;


