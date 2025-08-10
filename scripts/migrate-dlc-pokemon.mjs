#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase configuration.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Generation 9 DLC Pokemon from Teal Mask and Indigo Disk
const DLC_POKEMON_NAMES = [
  'dipplin',      // #1011
  'poltchageist', // #1012  
  'sinistcha',    // #1013
  'okidogi',      // #1014
  'munkidori',    // #1015
  'fezandipiti',  // #1016
  'ogerpon',      // #1017
  'archaludon',   // #1018
  'hydrapple',    // #1019
  'gouging-fire', // #1020
  'raging-bolt',  // #1021
  'iron-boulder', // #1022
  'iron-crown',   // #1023
  'terapagos',    // #1024
  'pecharunt'     // #1025
];

// Special categories for DLC Pokemon
const DLC_SPECIAL_CATEGORIES = {
  'okidogi': { is_legendary: false, is_mythical: false }, // Loyal Three
  'munkidori': { is_legendary: false, is_mythical: false }, // Loyal Three
  'fezandipiti': { is_legendary: false, is_mythical: false }, // Loyal Three
  'ogerpon': { is_legendary: true, is_mythical: false }, // Legendary
  'gouging-fire': { is_legendary: false, is_mythical: false }, // Paradox Pokemon
  'raging-bolt': { is_legendary: false, is_mythical: false }, // Paradox Pokemon
  'iron-boulder': { is_legendary: false, is_mythical: false }, // Paradox Pokemon
  'iron-crown': { is_legendary: false, is_mythical: false }, // Paradox Pokemon
  'terapagos': { is_legendary: true, is_mythical: false }, // Legendary
  'pecharunt': { is_legendary: false, is_mythical: true } // Mythical
};

async function fetchPokemonData(name) {
  try {
    console.log(`📥 Fetching ${name}...`);
    
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${name}`);
    if (!response.ok) {
      console.log(`⚠️  ${name} not found in PokeAPI`);
      return null;
    }
    
    const pokemon = await response.json();
    
    // Get species data for generation and evolution info
    let generation = 9; // All DLC Pokemon are Gen 9
    let region = 'paldea';
    let evolutionStage = 'basic';
    
    try {
      const speciesResponse = await fetch(pokemon.species.url);
      if (speciesResponse.ok) {
        const species = await speciesResponse.json();
        generation = species.generation.url.split('/').slice(-2, -1)[0];
        
        // Determine region based on generation
        const genToRegion = {
          1: 'kanto', 2: 'johto', 3: 'hoenn', 4: 'sinnoh',
          5: 'unova', 6: 'kalos', 7: 'alola', 8: 'galar', 9: 'paldea'
        };
        region = genToRegion[generation] || 'paldea';
        
        // Get evolution chain for evolution stage
        try {
          const evolutionChainResponse = await fetch(species.evolution_chain.url);
          if (evolutionChainResponse.ok) {
            const evolutionChain = await evolutionChainResponse.json();
            evolutionStage = determineEvolutionStage(pokemon.name, evolutionChain.chain);
          }
        } catch (e) {
          console.log(`⚠️ Could not determine evolution stage for ${name}`);
        }
      }
    } catch (e) {
      console.log(`⚠️ Could not fetch species data for ${name}, using defaults`);
    }
    
    // Get special category info
    const specialCategories = DLC_SPECIAL_CATEGORIES[name] || { is_legendary: false, is_mythical: false };
    
    // Format the Pokemon data for our database
    const pokemonData = {
      pokedex_number: pokemon.id,
      name: pokemon.name,
      display_name: pokemon.name.split('-').map(part => 
        part.charAt(0).toUpperCase() + part.slice(1)
      ).join('-'),
      types: pokemon.types.map(t => t.type.name),
      generation: parseInt(generation),
      region: region,
      height: pokemon.height / 10.0, // Convert to meters
      weight: pokemon.weight / 10.0, // Convert to kg
      evolution_stage: evolutionStage,
      base_stats: {
        hp: pokemon.stats.find(s => s.stat.name === 'hp')?.base_stat || 0,
        attack: pokemon.stats.find(s => s.stat.name === 'attack')?.base_stat || 0,
        defense: pokemon.stats.find(s => s.stat.name === 'defense')?.base_stat || 0,
        special_attack: pokemon.stats.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
        special_defense: pokemon.stats.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
        speed: pokemon.stats.find(s => s.stat.name === 'speed')?.base_stat || 0
      },
      abilities: pokemon.abilities.map(a => a.ability.name),
      is_legendary: specialCategories.is_legendary,
      is_mythical: specialCategories.is_mythical,
      sprite_url: pokemon.sprites.other?.['official-artwork']?.front_default || 
                  pokemon.sprites.front_default || ''
    };
    
    return pokemonData;
    
  } catch (error) {
    console.error(`❌ Error fetching ${name}:`, error.message);
    return null;
  }
}

// Determine evolution stage from evolution chain
function determineEvolutionStage(pokemonName, chain) {
  const findInChain = (node, name, stage = 'basic') => {
    if (node.species.name === name) {
      return stage;
    }
    
    if (node.evolves_to && node.evolves_to.length > 0) {
      for (const evolution of node.evolves_to) {
        const result = findInChain(evolution, name, 
          stage === 'basic' ? 'first' : 
          stage === 'first' ? 'second' : 'final'
        );
        if (result) return result;
      }
    }
    
    return null;
  };
  
  return findInChain(chain, pokemonName) || 'basic';
}

async function migrateDLCPokemon() {
  console.log('🌟 Starting migration of Generation 9 DLC Pokemon...');
  console.log(`📋 Total DLC Pokemon to process: ${DLC_POKEMON_NAMES.length}`);
  console.log('📦 From: Teal Mask & Indigo Disk DLCs\n');
  
  let successCount = 0;
  let errorCount = 0;
  let skippedCount = 0;
  
  for (const pokemonName of DLC_POKEMON_NAMES) {
    try {
      // Check if this Pokemon already exists
      const { data: existing, error: checkError } = await supabase
        .from('pokemon')
        .select('name, pokedex_number')
        .eq('name', pokemonName)
        .single();
        
      if (checkError && checkError.code !== 'PGRST116') {
        console.error(`❌ Error checking ${pokemonName}:`, checkError.message);
        errorCount++;
        continue;
      }
        
      if (existing) {
        console.log(`⏭️  ${pokemonName} already exists (ID: ${existing.pokedex_number}), skipping...`);
        skippedCount++;
        continue;
      }
      
      const pokemonData = await fetchPokemonData(pokemonName);
      
      if (pokemonData) {
        const { error } = await supabase
          .from('pokemon')
          .insert([pokemonData]);
          
        if (error) {
          console.error(`❌ Failed to insert ${pokemonName}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Successfully added ${pokemonName} (#${pokemonData.pokedex_number}) - ${pokemonData.types.join('/')} - Gen ${pokemonData.generation}`);
          if (pokemonData.is_legendary) {
            console.log(`   🌟 Legendary Pokemon!`);
          }
          if (pokemonData.is_mythical) {
            console.log(`   ✨ Mythical Pokemon!`);
          }
          successCount++;
        }
      } else {
        console.log(`❌ Failed to fetch data for ${pokemonName}`);
        errorCount++;
      }
      
      // Rate limiting - be nice to the API
      await new Promise(resolve => setTimeout(resolve, 500));
      
    } catch (error) {
      console.error(`❌ Error processing ${pokemonName}:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n🎉 DLC Pokemon migration complete!');
  console.log(`✅ Successfully added: ${successCount} Pokemon`);
  console.log(`⏭️  Already existed: ${skippedCount} Pokemon`);
  console.log(`❌ Errors: ${errorCount} Pokemon`);
  
  if (successCount > 0) {
    console.log('\n🔄 Refreshing materialized view...');
    try {
      const { error: refreshError } = await supabase.rpc('refresh_pokemon_type_combinations');
      if (refreshError) {
        console.error('❌ Failed to refresh materialized view:', refreshError);
      } else {
        console.log('✅ Materialized view refreshed successfully');
      }
    } catch (refreshErr) {
      console.error('❌ Error refreshing materialized view:', refreshErr.message);
    }
  }
  
  console.log('\n🎯 Summary of added DLC Pokemon:');
  console.log('📦 Teal Mask DLC: Dipplin, Poltchageist, Sinistcha, Okidogi, Munkidori, Fezandipiti, Ogerpon');
  console.log('💿 Indigo Disk DLC: Archaludon, Hydrapple, Gouging Fire, Raging Bolt, Iron Boulder, Iron Crown, Terapagos');
  console.log('🍑 Mochi Mayhem: Pecharunt');
  console.log('\n🚀 Your Pokedoku database is now complete with all Generation 9 Pokemon!');
}

// Run the migration
migrateDLCPokemon().catch(console.error);
