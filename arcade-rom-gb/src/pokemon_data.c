#include "pokemon_data.h"

// Minimal dataset for demo and fitting constraints
// Types: 1=Fire, 2=Water, 3=Grass

const PokemonGB POKEMON_GB[] = {
	{"Charmander", 1, 1},
	{"Charmeleon", 1, 1},
	{"Charizard", 1, 1},
	{"Cyndaquil", 1, 2},
	{"Quilava", 1, 2},
	{"Typhlosion", 1, 2},
	{"Torchic", 1, 3},
	{"Combusken", 1, 3},
	{"Blaziken", 1, 3},

	{"Squirtle", 2, 1},
	{"Wartortle", 2, 1},
	{"Blastoise", 2, 1},
	{"Totodile", 2, 2},
	{"Croconaw", 2, 2},
	{"Feraligatr", 2, 2},
	{"Mudkip", 2, 3},
	{"Marshtomp", 2, 3},
	{"Swampert", 2, 3},

	{"Bulbasaur", 3, 1},
	{"Ivysaur", 3, 1},
	{"Venusaur", 3, 1},
	{"Chikorita", 3, 2},
	{"Bayleef", 3, 2},
	{"Meganium", 3, 2},
	{"Treecko", 3, 3},
	{"Grovyle", 3, 3},
	{"Sceptile", 3, 3}
};

const UINT8 POKEMON_GB_COUNT = sizeof(POKEMON_GB) / sizeof(POKEMON_GB[0]);


