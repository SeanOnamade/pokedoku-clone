/**
 * Pokemon Data Migration Script
 * This script fetches Pokemon data from PokeAPI and populates Supabase
 * Run with: node scripts/migrate-pokemon-data.js
 */

import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

// Load environment variables from .env.local
dotenv.config({ path: '.env.local' });

// Configuration
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BATCH_SIZE = 50; // Process Pokemon in batches to avoid rate limits
const MAX_POKEMON = 1010; // Current max Pokemon ID

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing Supabase environment variables!');
  console.error('Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Region mapping for generations
const GENERATION_REGIONS = {
  1: 'kanto',
  2: 'johto', 
  3: 'hoenn',
  4: 'sinnoh',
  5: 'unova',
  6: 'kalos',
  7: 'alola',
  8: 'galar',
  9: 'paldea'
};

// Evolution stage detection
function getEvolutionStage(speciesData, evolutionChain) {
  try {
    const pokemonName = speciesData.name.toLowerCase();
    
    // Find this Pokemon in the evolution chain
    function findInChain(chain, depth = 0) {
      if (chain.species.name === pokemonName) {
        if (depth === 0) return 'basic';
        if (depth === 1) return 'first';
        if (depth === 2) return 'second';
        return 'final';
      }
      
      for (const evolution of chain.evolves_to) {
        const result = findInChain(evolution, depth + 1);
        if (result) return result;
      }
      return null;
    }
    
    return findInChain(evolutionChain.chain) || 'basic';
  } catch (error) {
    console.warn(`Could not determine evolution stage for ${speciesData.name}`);
    return 'basic';
  }
}

// Fetch Pokemon data from PokeAPI
async function fetchPokemonData(id) {
  try {
    console.log(`📥 Fetching Pokemon #${id}...`);
    
    // Fetch main Pokemon data
    const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
    if (!pokemonResponse.ok) {
      throw new Error(`Failed to fetch Pokemon #${id}: ${pokemonResponse.status}`);
    }
    const pokemon = await pokemonResponse.json();
    
    // Fetch species data for generation, legendary status, etc.
    const speciesResponse = await fetch(pokemon.species.url);
    if (!speciesResponse.ok) {
      throw new Error(`Failed to fetch species for #${id}: ${speciesResponse.status}`);
    }
    const species = await speciesResponse.json();
    
    // Fetch evolution chain
    let evolutionStage = 'basic';
    try {
      const evolutionResponse = await fetch(species.evolution_chain.url);
      const evolution = await evolutionResponse.json();
      evolutionStage = getEvolutionStage(species, evolution);
    } catch (error) {
      console.warn(`Could not fetch evolution chain for ${pokemon.name}`);
    }
    
    // Process the data
    const pokemonData = {
      pokedex_number: pokemon.id,
      name: pokemon.name,
      display_name: pokemon.name.includes('-') ? 
        pokemon.name.split('-').map(part => 
          part.charAt(0).toUpperCase() + part.slice(1)
        ).join('-') : 
        pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1),
      types: pokemon.types.map(t => t.type.name),
      generation: species.generation.url.split('/').slice(-2, -1)[0],
      region: GENERATION_REGIONS[parseInt(species.generation.url.split('/').slice(-2, -1)[0])],
      is_legendary: species.is_legendary,
      is_mythical: species.is_mythical,
      evolution_stage: evolutionStage,
      sprite_url: pokemon.sprites.other?.['official-artwork']?.front_default || 
                  pokemon.sprites.front_default,
      height: pokemon.height / 10, // Convert decimeters to meters
      weight: pokemon.weight / 10, // Convert hectograms to kg
      base_stats: {
        hp: pokemon.stats.find(s => s.stat.name === 'hp')?.base_stat || 0,
        attack: pokemon.stats.find(s => s.stat.name === 'attack')?.base_stat || 0,
        defense: pokemon.stats.find(s => s.stat.name === 'defense')?.base_stat || 0,
        special_attack: pokemon.stats.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
        special_defense: pokemon.stats.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
        speed: pokemon.stats.find(s => s.stat.name === 'speed')?.base_stat || 0
      },
      abilities: pokemon.abilities.map(a => a.ability.name)
    };
    
    console.log(`✅ Processed ${pokemonData.display_name} (${pokemonData.types.join('/')})`);
    return pokemonData;
    
  } catch (error) {
    console.error(`❌ Error fetching Pokemon #${id}:`, error.message);
    return null;
  }
}

// Insert Pokemon batch into Supabase
async function insertPokemonBatch(pokemonBatch) {
  const validPokemon = pokemonBatch.filter(p => p !== null);
  
  if (validPokemon.length === 0) {
    console.log('⚠️ No valid Pokemon in this batch, skipping...');
    return;
  }
  
  console.log(`💾 Inserting batch of ${validPokemon.length} Pokemon...`);
  
  const { data, error } = await supabase
    .from('pokemon')
    .insert(validPokemon);
    
  if (error) {
    console.error('❌ Error inserting Pokemon batch:', error);
    throw error;
  }
  
  console.log(`✅ Successfully inserted ${validPokemon.length} Pokemon`);
}

// Main migration function
async function migratePokemonData() {
  console.log('🚀 Starting Pokemon data migration...');
  console.log(`📊 Will process ${MAX_POKEMON} Pokemon in batches of ${BATCH_SIZE}`);
  
  // Clear existing data (optional)
  console.log('🧹 Clearing existing Pokemon data...');
  await supabase.from('pokemon').delete().gte('id', 0);
  
  let totalProcessed = 0;
  let totalInserted = 0;
  
  // Process in batches to avoid overwhelming the API
  for (let i = 1; i <= MAX_POKEMON; i += BATCH_SIZE) {
    const batchEnd = Math.min(i + BATCH_SIZE - 1, MAX_POKEMON);
    console.log(`\n📦 Processing batch ${i}-${batchEnd}...`);
    
    // Fetch batch of Pokemon
    const promises = [];
    for (let j = i; j <= batchEnd; j++) {
      promises.push(fetchPokemonData(j));
      // Small delay to be nice to PokeAPI
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    
    const pokemonBatch = await Promise.all(promises);
    totalProcessed += pokemonBatch.length;
    
    // Insert batch into Supabase
    await insertPokemonBatch(pokemonBatch);
    totalInserted += pokemonBatch.filter(p => p !== null).length;
    
    console.log(`📈 Progress: ${totalProcessed}/${MAX_POKEMON} processed, ${totalInserted} inserted`);
    
    // Small break between batches
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\n🎉 Pokemon data migration completed!');
  console.log(`📊 Final stats: ${totalInserted}/${totalProcessed} Pokemon successfully migrated`);
  
  // Refresh materialized views
  console.log('🔄 Refreshing type combinations view...');
  const { error: refreshError } = await supabase.rpc('refresh_type_combinations');
  if (refreshError) {
    console.warn('⚠️ Could not refresh type combinations:', refreshError);
  } else {
    console.log('✅ Type combinations view refreshed');
  }
}

// Run migration if called directly
const isMainModule = import.meta.url === `file://${process.argv[1]}` || 
                     import.meta.url.endsWith(process.argv[1]);

if (isMainModule) {
  console.log('🚀 Starting Pokemon data migration...');
  migratePokemonData()
    .then(() => {
      console.log('✨ Migration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Migration failed:', error);
      process.exit(1);
    });
}

export { migratePokemonData };
