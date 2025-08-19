#!/usr/bin/env node

/**
 * Create a minimal Pokemon dataset for testing
 * This creates a small, manageable dataset that git can handle easily
 */

const fs = require('fs').promises;
const path = require('path');

// Minimal Pokemon dataset for testing (first 50 Pokemon + some key ones)
const minimalPokemonData = [
  // Gen 1 starters and evolutions
  {id: 1, name: "Bulbasaur", type1: "Grass", type2: "Poison", generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: false, isMythical: false, isStarter: true, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 2, name: "Ivysaur", type1: "Grass", type2: "Poison", generation: 1, region: "Kanto", evolutionStage: "First", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 3, name: "Venusaur", type1: "Grass", type2: "Poison", generation: 1, region: "Kanto", evolutionStage: "Final", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 4, name: "Charmander", type1: "Fire", type2: null, generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: false, isMythical: false, isStarter: true, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 5, name: "Charmeleon", type1: "Fire", type2: null, generation: 1, region: "Kanto", evolutionStage: "First", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 6, name: "Charizard", type1: "Fire", type2: "Flying", generation: 1, region: "Kanto", evolutionStage: "Final", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 7, name: "Squirtle", type1: "Water", type2: null, generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: false, isMythical: false, isStarter: true, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 8, name: "Wartortle", type1: "Water", type2: null, generation: 1, region: "Kanto", evolutionStage: "First", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 9, name: "Blastoise", type1: "Water", type2: null, generation: 1, region: "Kanto", evolutionStage: "Final", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  
  // Some Electric types
  {id: 25, name: "Pikachu", type1: "Electric", type2: null, generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 26, name: "Raichu", type1: "Electric", type2: null, generation: 1, region: "Kanto", evolutionStage: "Final", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  
  // Some Psychic types
  {id: 63, name: "Abra", type1: "Psychic", type2: null, generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 64, name: "Kadabra", type1: "Psychic", type2: null, generation: 1, region: "Kanto", evolutionStage: "First", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 65, name: "Alakazam", type1: "Psychic", type2: null, generation: 1, region: "Kanto", evolutionStage: "Final", isLegendary: false, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  
  // Legendary
  {id: 150, name: "Mewtwo", type1: "Psychic", type2: null, generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: true, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  
  // Mythical
  {id: 151, name: "Mew", type1: "Psychic", type2: null, generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: false, isMythical: true, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  
  // Gen 2 examples
  {id: 152, name: "Chikorita", type1: "Grass", type2: null, generation: 2, region: "Johto", evolutionStage: "Basic", isLegendary: false, isMythical: false, isStarter: true, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 155, name: "Cyndaquil", type1: "Fire", type2: null, generation: 2, region: "Johto", evolutionStage: "Basic", isLegendary: false, isMythical: false, isStarter: true, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 158, name: "Totodile", type1: "Water", type2: null, generation: 2, region: "Johto", evolutionStage: "Basic", isLegendary: false, isMythical: false, isStarter: true, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  
  // Some variety for puzzle generation
  {id: 144, name: "Articuno", type1: "Ice", type2: "Flying", generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: true, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 145, name: "Zapdos", type1: "Electric", type2: "Flying", generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: true, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
  {id: 146, name: "Moltres", type1: "Fire", type2: "Flying", generation: 1, region: "Kanto", evolutionStage: "Basic", isLegendary: true, isMythical: false, isStarter: false, isFossil: false, isUltraBeast: false, isPseudoLegendary: false},
];

function generateMinimalCppSource(pokemonData) {
  console.log('⚙️ Generating minimal C++ source file...');
  
  // Helper function to convert string to enum
  const typeToEnum = (type) => {
    if (!type) return 'TYPE_NORMAL';
    const typeMap = {
      'Normal': 'TYPE_NORMAL', 'Fire': 'TYPE_FIRE', 'Water': 'TYPE_WATER',
      'Electric': 'TYPE_ELECTRIC', 'Grass': 'TYPE_GRASS', 'Ice': 'TYPE_ICE',
      'Fighting': 'TYPE_FIGHTING', 'Poison': 'TYPE_POISON', 'Ground': 'TYPE_GROUND',
      'Flying': 'TYPE_FLYING', 'Psychic': 'TYPE_PSYCHIC', 'Bug': 'TYPE_BUG',
      'Rock': 'TYPE_ROCK', 'Ghost': 'TYPE_GHOST', 'Dragon': 'TYPE_DRAGON',
      'Dark': 'TYPE_DARK', 'Steel': 'TYPE_STEEL', 'Fairy': 'TYPE_FAIRY'
    };
    return typeMap[type] || 'TYPE_NORMAL';
  };

  const regionToEnum = (region) => {
    const regionMap = {
      'Kanto': 'REGION_KANTO', 'Johto': 'REGION_JOHTO', 'Hoenn': 'REGION_HOENN',
      'Sinnoh': 'REGION_SINNOH', 'Unova': 'REGION_UNOVA', 'Kalos': 'REGION_KALOS',
      'Alola': 'REGION_ALOLA', 'Galar': 'REGION_GALAR', 'Paldea': 'REGION_PALDEA',
      'Hisui': 'REGION_HISUI'
    };
    return regionMap[region] || 'REGION_KANTO';
  };

  const stageToEnum = (stage) => {
    const stageMap = {
      'Basic': 'STAGE_BASIC', 'First': 'STAGE_FIRST', 
      'Second': 'STAGE_SECOND', 'Final': 'STAGE_FINAL'
    };
    return stageMap[stage] || 'STAGE_BASIC';
  };

  const pokemonEntries = pokemonData.map(p => {
    return `  {${p.id}, "${p.name}", ${typeToEnum(p.type1)}, ${typeToEnum(p.type2)}, ${p.generation}, ${regionToEnum(p.region)}, ${stageToEnum(p.evolutionStage)}, ${p.isLegendary}, ${p.isMythical}, ${p.isStarter}, ${p.isFossil}, ${p.isUltraBeast}, ${p.isPseudoLegendary}}`;
  }).join(',\n');

  const source = `#include "pokemon_data.h"
#include <unordered_map>

// Minimal Pokemon database for testing (${pokemonData.length} Pokemon)
const Pokemon POKEMON_DATABASE[] = {
${pokemonEntries}
};

const int POKEMON_COUNT = ${pokemonData.length};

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
}`;

  return source;
}

async function main() {
  console.log('🎮 Creating minimal Pokemon dataset for testing...');
  
  try {
    const dataDir = path.join(__dirname, '../data');
    
    // Generate minimal C++ source
    const sourceContent = generateMinimalCppSource(minimalPokemonData);
    await fs.writeFile(path.join(dataDir, 'pokemon_data.cpp'), sourceContent);
    
    console.log(`✅ Generated minimal Pokemon data: ${minimalPokemonData.length} Pokemon`);
    console.log('📊 Includes: Starters, Legendaries, Mythicals, and type variety');
    console.log('🎯 Perfect for testing puzzle generation and GitHub Actions build');
    
  } catch (error) {
    console.error('❌ Failed to create minimal data:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
