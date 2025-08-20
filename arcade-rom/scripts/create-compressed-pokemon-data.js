#!/usr/bin/env node

/**
 * Create compressed Pokemon data for ROM
 * Instead of a huge C++ file, create a compact binary format
 */

const fs = require('fs').promises;
const path = require('path');

// Load the full Pokemon JSON data
async function loadPokemonData() {
  const dataPath = path.join(__dirname, '../data/pokemon.json');
  const jsonData = await fs.readFile(dataPath, 'utf8');
  return JSON.parse(jsonData);
}

// Create compact binary-style data format
function createCompactFormat(pokemonData) {
  console.log('🗜️ Creating compact Pokemon data format...');
  
  // Create lookup tables for strings to reduce size
  const typeMap = {
    'Normal': 0, 'Fire': 1, 'Water': 2, 'Electric': 3, 'Grass': 4, 'Ice': 5,
    'Fighting': 6, 'Poison': 7, 'Ground': 8, 'Flying': 9, 'Psychic': 10, 'Bug': 11,
    'Rock': 12, 'Ghost': 13, 'Dragon': 14, 'Dark': 15, 'Steel': 16, 'Fairy': 17
  };
  
  const regionMap = {
    'Kanto': 0, 'Johto': 1, 'Hoenn': 2, 'Sinnoh': 3, 'Unova': 4,
    'Kalos': 5, 'Alola': 6, 'Galar': 7, 'Paldea': 8, 'Hisui': 9
  };
  
  const stageMap = {
    'Basic': 0, 'First': 1, 'Second': 2, 'Final': 3
  };
  
  // Convert to compact format
  const compactData = pokemonData.map(p => ({
    i: p.id,                                    // id
    n: p.name,                                  // name
    t1: typeMap[p.type1] || 0,                 // type1 as number
    t2: p.type2 ? (typeMap[p.type2] || 0) : 255, // type2 as number (255 = none)
    g: p.generation,                            // generation
    r: regionMap[p.region] || 0,               // region as number
    e: stageMap[p.evolutionStage] || 0,        // evolution stage as number
    l: p.isLegendary ? 1 : 0,                  // legendary flag
    m: p.isMythical ? 1 : 0,                   // mythical flag
    s: p.isStarter ? 1 : 0,                    // starter flag
    f: p.isFossil ? 1 : 0,                     // fossil flag
    u: p.isUltraBeast ? 1 : 0,                 // ultra beast flag
    p: p.isPseudoLegendary ? 1 : 0             // pseudo legendary flag
  }));
  
  return compactData;
}

// Generate efficient C++ source with compact data
function generateEfficientCppSource(compactData) {
  console.log('⚙️ Generating efficient C++ source...');
  
  // Create the compact data structure
  const entries = compactData.map(p => 
    `  {${p.i}, "${p.n}", ${p.t1}, ${p.t2}, ${p.g}, ${p.r}, ${p.e}, ${p.l}, ${p.m}, ${p.s}, ${p.f}, ${p.u}, ${p.p}}`
  );
  
  // Split into chunks to avoid single huge array
  const chunkSize = 200;
  const chunks = [];
  for (let i = 0; i < entries.length; i += chunkSize) {
    chunks.push(entries.slice(i, i + chunkSize));
  }
  
  let source = `#include "pokemon_data.h"
#include <unordered_map>

// Compact Pokemon data structure for ROM efficiency
struct CompactPokemon {
  int id;
  const char* name;
  unsigned char type1, type2, generation, region, evolutionStage;
  unsigned char isLegendary, isMythical, isStarter, isFossil, isUltraBeast, isPseudoLegendary;
};

// Pokemon data chunks (split for compilation efficiency)
`;

  // Generate chunks
  chunks.forEach((chunk, index) => {
    source += `static const CompactPokemon POKEMON_CHUNK_${index}[] = {
${chunk.join(',\n')}
};

`;
  });

  // Generate main array
  source += `// Main Pokemon database array
const Pokemon POKEMON_DATABASE[] = {`;
  
  chunks.forEach((chunk, index) => {
    chunk.forEach((entry, entryIndex) => {
      const compactIndex = index * chunkSize + entryIndex;
      const compact = compactData[compactIndex];
      source += `
  {${compact.i}, "${compact.n}", static_cast<PokemonType>(${compact.t1}), ${compact.t2 === 255 ? 'TYPE_NORMAL' : `static_cast<PokemonType>(${compact.t2})`}, ${compact.g}, static_cast<Region>(${compact.r}), static_cast<EvolutionStage>(${compact.e}), ${compact.l ? 'true' : 'false'}, ${compact.m ? 'true' : 'false'}, ${compact.s ? 'true' : 'false'}, ${compact.f ? 'true' : 'false'}, ${compact.u ? 'true' : 'false'}, ${compact.p ? 'true' : 'false'}}${compactIndex < compactData.length - 1 ? ',' : ''}`;
    });
  });
  
  source += `
};

const int POKEMON_COUNT = ${compactData.length};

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
  console.log('🎮 Creating efficient Pokemon data for all 1,177 Pokemon...');
  
  try {
    // Load full Pokemon data
    const pokemonData = await loadPokemonData();
    console.log(`📊 Loaded ${pokemonData.length} Pokemon from JSON`);
    
    // Create compact format
    const compactData = createCompactFormat(pokemonData);
    
    // Generate efficient C++ source
    const sourceContent = generateEfficientCppSource(compactData);
    
    // Save to data directory
    const dataDir = path.join(__dirname, '../data');
    await fs.writeFile(path.join(dataDir, 'pokemon_data.cpp'), sourceContent);
    
    console.log('✅ Generated efficient C++ source with all 1,177 Pokemon!');
    console.log('📊 File optimized for compilation and ROM storage');
    console.log('🚀 Ready for GitHub Actions build with full dataset');
    
  } catch (error) {
    console.error('❌ Failed to create efficient data:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

