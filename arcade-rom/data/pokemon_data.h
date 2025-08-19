#ifndef POKEMON_DATA_H
#define POKEMON_DATA_H

#include <string>
#include <vector>

// Pokemon types enum
enum PokemonType {
  TYPE_NORMAL = 0,
  TYPE_FIRE,
  TYPE_WATER,
  TYPE_ELECTRIC,
  TYPE_GRASS,
  TYPE_ICE,
  TYPE_FIGHTING,
  TYPE_POISON,
  TYPE_GROUND,
  TYPE_FLYING,
  TYPE_PSYCHIC,
  TYPE_BUG,
  TYPE_ROCK,
  TYPE_GHOST,
  TYPE_DRAGON,
  TYPE_DARK,
  TYPE_STEEL,
  TYPE_FAIRY
};

// Evolution stages enum
enum EvolutionStage {
  STAGE_BASIC = 0,
  STAGE_FIRST,
  STAGE_SECOND,
  STAGE_FINAL
};

// Regions enum
enum Region {
  REGION_KANTO = 0,
  REGION_JOHTO,
  REGION_HOENN,
  REGION_SINNOH,
  REGION_UNOVA,
  REGION_KALOS,
  REGION_ALOLA,
  REGION_GALAR,
  REGION_PALDEA,
  REGION_HISUI
};

// Pokemon data structure
struct Pokemon {
  int id;
  const char* name;
  PokemonType type1;
  PokemonType type2;  // TYPE_NORMAL means no second type
  int generation;
  Region region;
  EvolutionStage evolutionStage;
  bool isLegendary;
  bool isMythical;
  bool isStarter;
  bool isFossil;
  bool isUltraBeast;
  bool isPseudoLegendary;
};

// Helper functions
PokemonType stringToType(const std::string& type);
Region stringToRegion(const std::string& region);
EvolutionStage stringToEvolutionStage(const std::string& stage);
const char* typeToString(PokemonType type);
const char* regionToString(Region region);
const char* evolutionStageToString(EvolutionStage stage);

// Pokemon database
extern const Pokemon POKEMON_DATABASE[];
extern const int POKEMON_COUNT;

#endif // POKEMON_DATA_H