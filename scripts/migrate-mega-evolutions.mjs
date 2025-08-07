#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

// Important Mega Evolutions, especially those that change types
const MEGA_EVOLUTIONS = [
  // Type-changing Megas (most important for puzzle variety)
  'charizard-mega-x',     // Fire/Flying → Fire/Dragon ⭐
  'charizard-mega-y',     // Fire/Flying → Fire/Flying (same)
  'ampharos-mega',        // Electric → Electric/Dragon ⭐
  'sceptile-mega',        // Grass → Grass/Dragon ⭐
  'altaria-mega',         // Dragon/Flying → Dragon/Fairy ⭐
  'gyarados-mega',        // Water/Flying → Water/Dark ⭐
  'lopunny-mega',         // Normal → Normal/Fighting ⭐
  'pinsir-mega',          // Bug → Bug/Flying ⭐
  'aggron-mega',          // Steel/Rock → Steel ⭐
  'glalie-mega',          // Ice → Ice ⭐
  'diancie-mega',         // Rock/Fairy → Rock/Fairy (same)
  
  // Psychic type changers
  'mewtwo-mega-x',        // Psychic → Psychic/Fighting ⭐
  'mewtwo-mega-y',        // Psychic → Psychic (same)
  'alakazam-mega',        // Psychic → Psychic (same)
  'gardevoir-mega',       // Psychic/Fairy → Psychic/Fairy (same)
  'gallade-mega',         // Psychic/Fighting → Psychic/Fighting (same)
  'medicham-mega',        // Fighting/Psychic → Fighting/Psychic (same)
  
  // Other notable type-changing Megas
  'audino-mega',          // Normal → Normal/Fairy ⭐
  'aerodactyl-mega',      // Rock/Flying → Rock/Flying (same)
  'steelix-mega',         // Steel/Ground → Steel/Ground (same)
  'scizor-mega',          // Bug/Steel → Bug/Steel (same)
  'heracross-mega',       // Bug → Bug (same)
  'houndoom-mega',        // Dark/Fire → Dark/Fire (same)
  'tyranitar-mega',       // Rock/Dark → Rock/Dark (same)
  'sableye-mega',         // Dark/Ghost → Dark/Ghost (same)
  'mawile-mega',          // Steel/Fairy → Steel/Fairy (same)
  'manectric-mega',       // Electric → Electric (same)
  'sharpedo-mega',        // Water/Dark → Water/Dark (same)
  'camerupt-mega',        // Fire/Ground → Fire/Ground (same)
  'banette-mega',         // Ghost → Ghost (same)
  'absol-mega',           // Dark → Dark (same)
  'garchomp-mega',        // Dragon/Ground → Dragon/Ground (same)
  'lucario-mega',         // Fighting/Steel → Fighting/Steel (same)
  'abomasnow-mega',       // Grass/Ice → Grass/Ice (same)
  
  // Starter Megas
  'venusaur-mega',        // Grass/Poison → Grass/Poison (same)
  'blastoise-mega',       // Water → Water (same)
  'blaziken-mega',        // Fire/Fighting → Fire/Fighting (same)
  'swampert-mega',        // Water/Ground → Water/Ground (same)
  
  // Legendary/Mythical Megas
  'rayquaza-mega',        // Dragon/Flying → Dragon/Flying (same)
  'latios-mega',          // Dragon/Psychic → Dragon/Psychic (same)
  'latias-mega',          // Dragon/Psychic → Dragon/Psychic (same)
];

// Mega-specific overrides for generation/region
const MEGA_OVERRIDES = {
  // All Megas are from Gen 6 (when Mega Evolution was introduced)
  // But they retain their original region designation
};

async function fetchMegaData(megaName) {
  try {
    console.log(`📥 Fetching ${megaName}...`);
    
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${megaName}`);
    if (!response.ok) {
      console.log(`⚠️  ${megaName} not found in PokeAPI`);
      return null;
    }
    
    const pokemon = await response.json();
    
    // Get species data for region info
    let region = 'unknown';
    let baseGeneration = 6; // Megas introduced in Gen 6
    
    try {
      const speciesResponse = await fetch(pokemon.species.url);
      if (speciesResponse.ok) {
        const species = await speciesResponse.json();
        const speciesGen = species.generation.url.split('/').slice(-2, -1)[0];
        
        // Determine region based on the base Pokemon's original generation
        const genToRegion = {
          1: 'kanto', 2: 'johto', 3: 'hoenn', 4: 'sinnoh',
          5: 'unova', 6: 'kalos', 7: 'alola', 8: 'galar', 9: 'paldea'
        };
        region = genToRegion[speciesGen] || 'kalos'; // Default to Kalos for Megas
      }
    } catch (e) {
      console.log(`⚠️ Could not fetch species data for ${megaName}`);
      region = 'kalos'; // Default for Megas
    }
    
    // Format the Pokemon data for our database
    const pokemonData = {
      pokedex_number: pokemon.id,
      name: pokemon.name,
      display_name: pokemon.name.split('-').map(part => 
        part.charAt(0).toUpperCase() + part.slice(1)
      ).join('-'),
      types: pokemon.types.map(t => t.type.name),
      generation: 6, // All Megas are Gen 6 mechanically
      region: region,
      height: pokemon.height / 10.0,
      weight: pokemon.weight / 10.0,
      evolution_stage: null, // Megas are temporary transformations, not permanent evolutions
      base_stats: {
        hp: pokemon.stats.find(s => s.stat.name === 'hp')?.base_stat || 0,
        attack: pokemon.stats.find(s => s.stat.name === 'attack')?.base_stat || 0,
        defense: pokemon.stats.find(s => s.stat.name === 'defense')?.base_stat || 0,
        special_attack: pokemon.stats.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
        special_defense: pokemon.stats.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
        speed: pokemon.stats.find(s => s.stat.name === 'speed')?.base_stat || 0
      },
      abilities: pokemon.abilities.map(a => a.ability.name),
      is_legendary: false,
      is_mythical: false,
      sprite_url: pokemon.sprites.other?.['official-artwork']?.front_default || 
                  pokemon.sprites.front_default || ''
    };
    
    return pokemonData;
    
  } catch (error) {
    console.error(`❌ Error fetching ${megaName}:`, error.message);
    return null;
  }
}

async function migrateMegaEvolutions() {
  console.log('⚡ Starting Mega Evolution migration...');
  console.log(`📋 Total Megas to process: ${MEGA_EVOLUTIONS.length}`);
  console.log('🌟 Focus: Type-changing Megas for puzzle variety\n');
  
  let successCount = 0;
  let errorCount = 0;
  let skippedCount = 0;
  
  for (const megaName of MEGA_EVOLUTIONS) {
    try {
      // Check if this Mega already exists
      const { data: existing } = await supabase
        .from('pokemon')
        .select('name')
        .eq('name', megaName)
        .single();
        
      if (existing) {
        console.log(`⏭️  ${megaName} already exists, skipping...`);
        skippedCount++;
        continue;
      }
      
      const megaData = await fetchMegaData(megaName);
      
      if (megaData) {
        const { error } = await supabase
          .from('pokemon')
          .insert([megaData]);
          
        if (error) {
          console.error(`❌ Failed to insert ${megaName}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Added ${megaName} - Types: ${megaData.types.join('/')} (Gen ${megaData.generation})`);
          successCount++;
        }
      } else {
        console.log(`❌ Failed to fetch data for ${megaName}`);
        errorCount++;
      }
      
      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.error(`❌ Error processing ${megaName}:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n⚡ Mega Evolution migration complete!');
  console.log(`✅ Successfully added: ${successCount} Megas`);
  console.log(`⏭️  Already existed: ${skippedCount} Megas`);
  console.log(`❌ Errors: ${errorCount} Megas`);
  
  if (successCount > 0) {
    console.log('\n🎯 New type combinations now available:');
    console.log('• Fire/Dragon (Charizard-Mega-X)');
    console.log('• Electric/Dragon (Ampharos-Mega)');
    console.log('• Grass/Dragon (Sceptile-Mega)');
    console.log('• Dragon/Fairy (Altaria-Mega)');
    console.log('• Water/Dark (Gyarados-Mega)');
    console.log('• Normal/Fighting (Lopunny-Mega)');
    console.log('• Bug/Flying (Pinsir-Mega)');
    console.log('• Plus many more!');
  }
}

migrateMegaEvolutions().catch(console.error);
