#!/usr/bin/env node

/**
 * Pokemon Data Extraction Script
 * 
 * Extracts Pokemon data from the existing Pokédoku Supabase database
 * and converts it to C++ compatible format for the arcade ROM.
 */

const fs = require('fs').promises;
const path = require('path');

// We'll import the existing Supabase client from the main project
const { createClient } = require('@supabase/supabase-js');

// Load environment variables from the main project
require('dotenv').config({ path: path.join(__dirname, '../../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Supabase environment variables not found!');
  console.error('Make sure .env.local exists in the main project with:');
  console.error('- NEXT_PUBLIC_SUPABASE_URL');
  console.error('- NEXT_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Extract all Pokemon data from Supabase
 */
async function extractPokemonData() {
  console.log('🔍 Connecting to Supabase...');
  
  try {
    // Get count first to see how many Pokemon we should expect
    const { count, error: countError } = await supabase
      .from('pokemon')
      .select('*', { count: 'exact', head: true });
    
    if (countError) {
      console.warn('⚠️ Could not get Pokemon count:', countError.message);
    } else {
      console.log(`📊 Database contains ${count} Pokemon total`);
    }

    // Get ALL Pokemon using pagination approach
    let allPokemon = [];
    let start = 0;
    const batchSize = 1000;
    let hasMore = true;
    
    while (hasMore) {
      const { data: batch, error: batchError } = await supabase
        .from('pokemon')
        .select('*')
        .order('id')
        .range(start, start + batchSize - 1);
      
      if (batchError) {
        throw new Error(`Batch fetch error: ${batchError.message}`);
      }
      
      if (batch && batch.length > 0) {
        allPokemon = allPokemon.concat(batch);
        console.log(`📦 Fetched batch: ${batch.length} Pokemon (total: ${allPokemon.length})`);
        
        // If we got less than batchSize, we're done
        if (batch.length < batchSize) {
          hasMore = false;
        } else {
          start += batchSize;
        }
      } else {
        hasMore = false;
      }
    }
    
    const pokemon = allPokemon;

    if (!pokemon || pokemon.length === 0) {
      throw new Error('No Pokemon data found in database');
    }

    console.log(`✅ Successfully extracted ${pokemon.length} Pokemon`);
    
    // Check if we got all Pokemon
    if (count && pokemon.length < count) {
      console.warn(`⚠️ Only got ${pokemon.length} out of ${count} Pokemon - may need pagination`);
      console.warn('   This is likely due to Supabase default limits');
    } else if (count && pokemon.length >= count) {
      console.log(`✅ Got all ${pokemon.length} Pokemon from database!`);
    }
    
    return pokemon;
  } catch (error) {
    console.error('❌ Failed to extract Pokemon data:', error.message);
    process.exit(1);
  }
}

/**
 * Convert Supabase Pokemon data to arcade ROM format
 */
function convertToArcadeFormat(pokemon) {
  console.log('🔄 Converting to arcade format...');
  
  return pokemon.map(p => ({
    id: p.id,
    name: p.name || 'Unknown',
    type1: p.type1 || 'Normal',
    type2: p.type2 || null,
    generation: p.generation || 1,
    region: p.region || 'Kanto',
    evolutionStage: p.evolution_stage || 'Basic',
    isLegendary: Boolean(p.is_legendary),
    isMythical: Boolean(p.is_mythical),
    isStarter: Boolean(p.is_starter),
    isFossil: Boolean(p.is_fossil),
    isUltraBeast: Boolean(p.is_ultra_beast),
    isPseudoLegendary: Boolean(p.is_pseudo_legendary),
    spriteUrl: p.sprite_url || null
  }));
}

/**
 * Generate C++ header file with Pokemon data
 */
function generateCppHeader(pokemonData) {
  console.log('⚙️ Generating C++ header file...');
  
  const header = `#ifndef POKEMON_DATA_H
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

#endif // POKEMON_DATA_H`;

  return header;
}

/**
 * Generate C++ source file with Pokemon data
 */
function generateCppSource(pokemonData) {
  console.log('⚙️ Generating C++ source file...');
  
  // Helper function to convert string to enum
  const typeToEnum = (type) => {
    if (!type) return 'TYPE_NORMAL';
    const typeMap = {
      'Normal': 'TYPE_NORMAL',
      'Fire': 'TYPE_FIRE',
      'Water': 'TYPE_WATER',
      'Electric': 'TYPE_ELECTRIC',
      'Grass': 'TYPE_GRASS',
      'Ice': 'TYPE_ICE',
      'Fighting': 'TYPE_FIGHTING',
      'Poison': 'TYPE_POISON',
      'Ground': 'TYPE_GROUND',
      'Flying': 'TYPE_FLYING',
      'Psychic': 'TYPE_PSYCHIC',
      'Bug': 'TYPE_BUG',
      'Rock': 'TYPE_ROCK',
      'Ghost': 'TYPE_GHOST',
      'Dragon': 'TYPE_DRAGON',
      'Dark': 'TYPE_DARK',
      'Steel': 'TYPE_STEEL',
      'Fairy': 'TYPE_FAIRY'
    };
    return typeMap[type] || 'TYPE_NORMAL';
  };

  const regionToEnum = (region) => {
    const regionMap = {
      'Kanto': 'REGION_KANTO',
      'Johto': 'REGION_JOHTO',
      'Hoenn': 'REGION_HOENN',
      'Sinnoh': 'REGION_SINNOH',
      'Unova': 'REGION_UNOVA',
      'Kalos': 'REGION_KALOS',
      'Alola': 'REGION_ALOLA',
      'Galar': 'REGION_GALAR',
      'Paldea': 'REGION_PALDEA',
      'Hisui': 'REGION_HISUI'
    };
    return regionMap[region] || 'REGION_KANTO';
  };

  const stageToEnum = (stage) => {
    const stageMap = {
      'Basic': 'STAGE_BASIC',
      'First': 'STAGE_FIRST',
      'Second': 'STAGE_SECOND',
      'Final': 'STAGE_FINAL'
    };
    return stageMap[stage] || 'STAGE_BASIC';
  };

  const pokemonEntries = pokemonData.map(p => {
    return `  {${p.id}, "${p.name}", ${typeToEnum(p.type1)}, ${typeToEnum(p.type2)}, ${p.generation}, ${regionToEnum(p.region)}, ${stageToEnum(p.evolutionStage)}, ${p.isLegendary}, ${p.isMythical}, ${p.isStarter}, ${p.isFossil}, ${p.isUltraBeast}, ${p.isPseudoLegendary}}`;
  }).join(',\n');

  const source = `#include "pokemon_data.h"
#include <unordered_map>

// Pokemon database array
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

/**
 * Main extraction process
 */
async function main() {
  console.log('🎮 Pokédoku Arcade ROM - Pokemon Data Extraction');
  console.log('================================================');
  
  try {
    // Extract Pokemon data from Supabase
    const rawPokemonData = await extractPokemonData();
    
    // Convert to arcade format
    const arcadePokemonData = convertToArcadeFormat(rawPokemonData);
    
    // Save JSON data for debugging
    const dataDir = path.join(__dirname, '../data');
    await fs.writeFile(
      path.join(dataDir, 'pokemon.json'), 
      JSON.stringify(arcadePokemonData, null, 2)
    );
    console.log('💾 Saved pokemon.json for debugging');
    
    // Generate C++ files
    const headerContent = generateCppHeader(arcadePokemonData);
    const sourceContent = generateCppSource(arcadePokemonData);
    
    await fs.writeFile(path.join(dataDir, 'pokemon_data.h'), headerContent);
    await fs.writeFile(path.join(dataDir, 'pokemon_data.cpp'), sourceContent);
    
    console.log('✅ Generated C++ header and source files');
    console.log(`📊 Total Pokemon: ${arcadePokemonData.length}`);
    
    // Show some statistics
    const typeStats = {};
    const regionStats = {};
    arcadePokemonData.forEach(p => {
      typeStats[p.type1] = (typeStats[p.type1] || 0) + 1;
      regionStats[p.region] = (regionStats[p.region] || 0) + 1;
    });
    
    console.log('\n📈 Data Statistics:');
    console.log('Types:', Object.keys(typeStats).length);
    console.log('Regions:', Object.keys(regionStats).length);
    console.log('Legendary:', arcadePokemonData.filter(p => p.isLegendary).length);
    console.log('Mythical:', arcadePokemonData.filter(p => p.isMythical).length);
    
    console.log('\n🎯 Next Steps:');
    console.log('1. Review generated files in arcade-rom/data/');
    console.log('2. Set up C++ project with SDL2');
    console.log('3. Port puzzle generation logic');
    
  } catch (error) {
    console.error('❌ Extraction failed:', error.message);
    process.exit(1);
  }
}

// Run the extraction
if (require.main === module) {
  main();
}
