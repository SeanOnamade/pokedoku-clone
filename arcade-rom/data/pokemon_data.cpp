#include "pokemon_data.h"
#include <unordered_map>

// Minimal Pokemon database for testing (22 Pokemon)
const Pokemon POKEMON_DATABASE[] = {
  {1, "Bulbasaur", TYPE_GRASS, TYPE_POISON, 1, REGION_KANTO, STAGE_BASIC, false, false, true, false, false, false},
  {2, "Ivysaur", TYPE_GRASS, TYPE_POISON, 1, REGION_KANTO, STAGE_FIRST, false, false, false, false, false, false},
  {3, "Venusaur", TYPE_GRASS, TYPE_POISON, 1, REGION_KANTO, STAGE_FINAL, false, false, false, false, false, false},
  {4, "Charmander", TYPE_FIRE, TYPE_NORMAL, 1, REGION_KANTO, STAGE_BASIC, false, false, true, false, false, false},
  {5, "Charmeleon", TYPE_FIRE, TYPE_NORMAL, 1, REGION_KANTO, STAGE_FIRST, false, false, false, false, false, false},
  {6, "Charizard", TYPE_FIRE, TYPE_FLYING, 1, REGION_KANTO, STAGE_FINAL, false, false, false, false, false, false},
  {7, "Squirtle", TYPE_WATER, TYPE_NORMAL, 1, REGION_KANTO, STAGE_BASIC, false, false, true, false, false, false},
  {8, "Wartortle", TYPE_WATER, TYPE_NORMAL, 1, REGION_KANTO, STAGE_FIRST, false, false, false, false, false, false},
  {9, "Blastoise", TYPE_WATER, TYPE_NORMAL, 1, REGION_KANTO, STAGE_FINAL, false, false, false, false, false, false},
  {25, "Pikachu", TYPE_ELECTRIC, TYPE_NORMAL, 1, REGION_KANTO, STAGE_BASIC, false, false, false, false, false, false},
  {26, "Raichu", TYPE_ELECTRIC, TYPE_NORMAL, 1, REGION_KANTO, STAGE_FINAL, false, false, false, false, false, false},
  {63, "Abra", TYPE_PSYCHIC, TYPE_NORMAL, 1, REGION_KANTO, STAGE_BASIC, false, false, false, false, false, false},
  {64, "Kadabra", TYPE_PSYCHIC, TYPE_NORMAL, 1, REGION_KANTO, STAGE_FIRST, false, false, false, false, false, false},
  {65, "Alakazam", TYPE_PSYCHIC, TYPE_NORMAL, 1, REGION_KANTO, STAGE_FINAL, false, false, false, false, false, false},
  {150, "Mewtwo", TYPE_PSYCHIC, TYPE_NORMAL, 1, REGION_KANTO, STAGE_BASIC, true, false, false, false, false, false},
  {151, "Mew", TYPE_PSYCHIC, TYPE_NORMAL, 1, REGION_KANTO, STAGE_BASIC, false, true, false, false, false, false},
  {152, "Chikorita", TYPE_GRASS, TYPE_NORMAL, 2, REGION_JOHTO, STAGE_BASIC, false, false, true, false, false, false},
  {155, "Cyndaquil", TYPE_FIRE, TYPE_NORMAL, 2, REGION_JOHTO, STAGE_BASIC, false, false, true, false, false, false},
  {158, "Totodile", TYPE_WATER, TYPE_NORMAL, 2, REGION_JOHTO, STAGE_BASIC, false, false, true, false, false, false},
  {144, "Articuno", TYPE_ICE, TYPE_FLYING, 1, REGION_KANTO, STAGE_BASIC, true, false, false, false, false, false},
  {145, "Zapdos", TYPE_ELECTRIC, TYPE_FLYING, 1, REGION_KANTO, STAGE_BASIC, true, false, false, false, false, false},
  {146, "Moltres", TYPE_FIRE, TYPE_FLYING, 1, REGION_KANTO, STAGE_BASIC, true, false, false, false, false, false}
};

const int POKEMON_COUNT = 22;

// Helper function implementations
PokemonType stringToType(const std::string& type) {
  static std::unordered_map<std::string, PokemonType> typeMap = {
    {"Normal", TYPE_NORMAL}, {"Fire", TYPE_FIRE}, {"Water", TYPE_WATER},
    {"Electric", TYPE_ELECTRIC}, {"Grass", TYPE_GRASS}, {"Ice", TYPE_ICE},
    {"Fighting", TYPE_FIGHTING}, {"Poison", TYPE_POISON}, {"Ground", TYPE_GROUND},
    {"Flying", TYPE_FLYING}, {"Psychic", TYPE_PSYCHIC}, {"Bug", TYPE_BUG},
    {"Rock", TYPE_ROCK}, {"Ghost", TYPE_GHOST}, {"Dragon", TYPE_DRAGON},
    {"Dark", TYPE_DARK}, {"Steel", TYPE_STEEL}, {"Fairy", TYPE_FAIRY}
  };
  auto it = typeMap.find(type);
  return (it != typeMap.end()) ? it->second : TYPE_NORMAL;
}

Region stringToRegion(const std::string& region) {
  static std::unordered_map<std::string, Region> regionMap = {
    {"Kanto", REGION_KANTO}, {"Johto", REGION_JOHTO}, {"Hoenn", REGION_HOENN},
    {"Sinnoh", REGION_SINNOH}, {"Unova", REGION_UNOVA}, {"Kalos", REGION_KALOS},
    {"Alola", REGION_ALOLA}, {"Galar", REGION_GALAR}, {"Paldea", REGION_PALDEA},
    {"Hisui", REGION_HISUI}
  };
  auto it = regionMap.find(region);
  return (it != regionMap.end()) ? it->second : REGION_KANTO;
}

EvolutionStage stringToEvolutionStage(const std::string& stage) {
  static std::unordered_map<std::string, EvolutionStage> stageMap = {
    {"Basic", STAGE_BASIC}, {"First", STAGE_FIRST}, 
    {"Second", STAGE_SECOND}, {"Final", STAGE_FINAL}
  };
  auto it = stageMap.find(stage);
  return (it != stageMap.end()) ? it->second : STAGE_BASIC;
}

const char* typeToString(PokemonType type) {
  static const char* typeNames[] = {
    "Normal", "Fire", "Water", "Electric", "Grass", "Ice",
    "Fighting", "Poison", "Ground", "Flying", "Psychic", "Bug",
    "Rock", "Ghost", "Dragon", "Dark", "Steel", "Fairy"
  };
  return typeNames[type];
}

const char* regionToString(Region region) {
  static const char* regionNames[] = {
    "Kanto", "Johto", "Hoenn", "Sinnoh", "Unova", 
    "Kalos", "Alola", "Galar", "Paldea", "Hisui"
  };
  return regionNames[region];
}

const char* evolutionStageToString(EvolutionStage stage) {
  static const char* stageNames[] = {
    "Basic", "First", "Second", "Final"
  };
  return stageNames[stage];
}