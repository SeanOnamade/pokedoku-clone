#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import { config } from 'dotenv';

// Load environment variables from both .env and .env.local
config({ path: '.env' });
config({ path: '.env.local' });

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Environment check (uncomment for debugging)
// console.log('🔍 Environment variables check:');
// console.log('SUPABASE_URL:', process.env.SUPABASE_URL ? '[SET]' : '[NOT SET]');
// console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '[SET]' : '[NOT SET]');

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase configuration. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Comprehensive list of ALL important Pokemon forms
const ALL_IMPORTANT_FORMS = [
  // Regional Forms (Alolan)
  'raichu-alola', 'sandshrew-alola', 'sandslash-alola', 'vulpix-alola', 'ninetales-alola',
  'diglett-alola', 'dugtrio-alola', 'meowth-alola', 'persian-alola', 'geodude-alola',
  'graveler-alola', 'golem-alola', 'grimer-alola', 'muk-alola', 'exeggutor-alola',
  'marowak-alola', 
  
  // Regional Forms (Galarian)
  'meowth-galar', 'ponyta-galar', 'rapidash-galar', 'slowpoke-galar', 'slowbro-galar',
  'farfetchd-galar', 'weezing-galar', 'mr-mime-galar', 'articuno-galar', 'zapdos-galar',
  'moltres-galar', 'slowking-galar', 'corsola-galar', 'zigzagoon-galar', 'linoone-galar',
  'darumaka-galar', 'darmanitan-galar', 'yamask-galar', 'stunfisk-galar',
  
  // Regional Forms (Hisuian)
  'growlithe-hisui', 'arcanine-hisui', 'voltorb-hisui', 'electrode-hisui', 'typhlosion-hisui',
  'qwilfish-hisui', 'sneasel-hisui', 'samurott-hisui', 'lilligant-hisui', 'zorua-hisui',
  'zoroark-hisui', 'braviary-hisui', 'sliggoo-hisui', 'goodra-hisui', 'avalugg-hisui',
  'decidueye-hisui',
  
  // Regional Forms (Paldean)
  'tauros-paldea-combat', 'tauros-paldea-blaze', 'tauros-paldea-aqua', 'wooper-paldea',
  
  // Rotom Forms - CRITICAL MISSING FORMS
  'rotom-heat', 'rotom-wash', 'rotom-frost', 'rotom-fan', 'rotom-mow',
  
  // Urshifu Forms - CRITICAL MISSING FORMS  
  'urshifu-single-strike', 'urshifu-rapid-strike',
  
  // Toxtricity Forms - MISSING LOW KEY FORM
  'toxtricity-amped', 'toxtricity-low-key',
  
  // Lycanroc Forms
  'lycanroc-midday', 'lycanroc-midnight', 'lycanroc-dusk',
  
  // Oricorio Forms
  'oricorio-baile', 'oricorio-pom-pom', 'oricorio-pau', 'oricorio-sensu',
  
  // Wishiwashi Forms
  'wishiwashi-solo', 'wishiwashi-school',
  
  // Minior Forms
  'minior-red-meteor', 'minior-orange-meteor', 'minior-yellow-meteor', 'minior-green-meteor',
  'minior-blue-meteor', 'minior-indigo-meteor', 'minior-violet-meteor',
  
  // Necrozma Forms
  'necrozma-dusk', 'necrozma-dawn', 'necrozma-ultra',
  
  // Calyrex Forms  
  'calyrex-ice', 'calyrex-shadow',
  
  // Kyurem Forms
  'kyurem-black', 'kyurem-white',
  
  // Zygarde Forms
  'zygarde-10', 'zygarde-50', 'zygarde-complete',
  
  // Hoopa Forms
  'hoopa-confined', 'hoopa-unbound',
  
  // Gourgeist Forms
  'gourgeist-small', 'gourgeist-average', 'gourgeist-large', 'gourgeist-super',
  
  // Pumpkaboo Forms
  'pumpkaboo-small', 'pumpkaboo-average', 'pumpkaboo-large', 'pumpkaboo-super',
  
  // Wormadam Forms
  'wormadam-plant', 'wormadam-sandy', 'wormadam-trash',
  
  // Shaymin Forms
  'shaymin-land', 'shaymin-sky',
  
  // Giratina Forms
  'giratina-altered', 'giratina-origin',
  
  // Deoxys Forms
  'deoxys-normal', 'deoxys-attack', 'deoxys-defense', 'deoxys-speed',
  
  // Castform Forms
  'castform-normal', 'castform-sunny', 'castform-rainy', 'castform-snowy'
];

// Form-specific generation and region mapping
const FORM_OVERRIDES = {
  // Alolan forms should be Gen 7, not base Pokemon generation
  'raichu-alola': { generation: 7, region: 'alola' },
  'sandshrew-alola': { generation: 7, region: 'alola' },
  'sandslash-alola': { generation: 7, region: 'alola' },
  'vulpix-alola': { generation: 7, region: 'alola' },
  'ninetales-alola': { generation: 7, region: 'alola' },
  'diglett-alola': { generation: 7, region: 'alola' },
  'dugtrio-alola': { generation: 7, region: 'alola' },
  'meowth-alola': { generation: 7, region: 'alola' },
  'persian-alola': { generation: 7, region: 'alola' },
  'geodude-alola': { generation: 7, region: 'alola' },
  'graveler-alola': { generation: 7, region: 'alola' },
  'golem-alola': { generation: 7, region: 'alola' },
  'grimer-alola': { generation: 7, region: 'alola' },
  'muk-alola': { generation: 7, region: 'alola' },
  'exeggutor-alola': { generation: 7, region: 'alola' },
  'marowak-alola': { generation: 7, region: 'alola' },
  
  // Galarian forms should be Gen 8
  'meowth-galar': { generation: 8, region: 'galar' },
  'ponyta-galar': { generation: 8, region: 'galar' },
  'rapidash-galar': { generation: 8, region: 'galar' },
  'slowpoke-galar': { generation: 8, region: 'galar' },
  'slowbro-galar': { generation: 8, region: 'galar' },
  'farfetchd-galar': { generation: 8, region: 'galar' },
  'weezing-galar': { generation: 8, region: 'galar' },
  'mr-mime-galar': { generation: 8, region: 'galar' },
  'articuno-galar': { generation: 8, region: 'galar' },
  'zapdos-galar': { generation: 8, region: 'galar' },
  'moltres-galar': { generation: 8, region: 'galar' },
  'slowking-galar': { generation: 8, region: 'galar' },
  'corsola-galar': { generation: 8, region: 'galar' },
  'zigzagoon-galar': { generation: 8, region: 'galar' },
  'linoone-galar': { generation: 8, region: 'galar' },
  'darumaka-galar': { generation: 8, region: 'galar' },
  'darmanitan-galar': { generation: 8, region: 'galar' },
  'yamask-galar': { generation: 8, region: 'galar' },
  'stunfisk-galar': { generation: 8, region: 'galar' },
  
  // Hisuian forms should be Gen 8 (Legends Arceus)
  'growlithe-hisui': { generation: 8, region: 'hisui' },
  'arcanine-hisui': { generation: 8, region: 'hisui' },
  'voltorb-hisui': { generation: 8, region: 'hisui' },
  'electrode-hisui': { generation: 8, region: 'hisui' },
  'typhlosion-hisui': { generation: 8, region: 'hisui' },
  'qwilfish-hisui': { generation: 8, region: 'hisui' },
  'sneasel-hisui': { generation: 8, region: 'hisui' },
  'samurott-hisui': { generation: 8, region: 'hisui' },
  'lilligant-hisui': { generation: 8, region: 'hisui' },
  'zorua-hisui': { generation: 8, region: 'hisui' },
  'zoroark-hisui': { generation: 8, region: 'hisui' },
  'braviary-hisui': { generation: 8, region: 'hisui' },
  'sliggoo-hisui': { generation: 8, region: 'hisui' },
  'goodra-hisui': { generation: 8, region: 'hisui' },
  'avalugg-hisui': { generation: 8, region: 'hisui' },
  'decidueye-hisui': { generation: 8, region: 'hisui' },
  
  // Rotom forms are still Gen 4
  'rotom-heat': { generation: 4, region: 'sinnoh' },
  'rotom-wash': { generation: 4, region: 'sinnoh' },
  'rotom-frost': { generation: 4, region: 'sinnoh' },
  'rotom-fan': { generation: 4, region: 'sinnoh' },
  'rotom-mow': { generation: 4, region: 'sinnoh' },
  
  // Urshifu forms are Gen 8
  'urshifu-single-strike': { generation: 8, region: 'galar' },
  'urshifu-rapid-strike': { generation: 8, region: 'galar' },
  
  // Toxtricity forms are Gen 8
  'toxtricity-amped': { generation: 8, region: 'galar' },
  'toxtricity-low-key': { generation: 8, region: 'galar' }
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
    
    // Use form overrides if available, otherwise get from species
    let generation = 1;
    let region = 'unknown';
    
    if (FORM_OVERRIDES[name]) {
      generation = FORM_OVERRIDES[name].generation;
      region = FORM_OVERRIDES[name].region;
    } else {
      // Get species data for generation info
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
          region = genToRegion[generation] || 'unknown';
        }
      } catch (e) {
        console.log(`⚠️ Could not fetch species data for ${name}`);
      }
    }
    
    // Determine evolution stage based on species data
    let evolutionStage = 'basic';
    try {
      const speciesResponse = await fetch(pokemon.species.url);
      if (speciesResponse.ok) {
        const species = await speciesResponse.json();
        const evolutionChainResponse = await fetch(species.evolution_chain.url);
        if (evolutionChainResponse.ok) {
          const evolutionChain = await evolutionChainResponse.json();
          evolutionStage = determineEvolutionStage(pokemon.name, evolutionChain.chain);
        }
      }
    } catch (e) {
      console.log(`⚠️ Could not determine evolution stage for ${name}`);
    }
    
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
      is_legendary: false, // Most forms are not legendary
      is_mythical: false,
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

async function migrateAllForms() {
  console.log('🌟 Starting migration of ALL important Pokemon forms...');
  console.log(`📋 Total forms to process: ${ALL_IMPORTANT_FORMS.length}`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const formName of ALL_IMPORTANT_FORMS) {
    try {
      // Check if this Pokemon already exists
      const { data: existing } = await supabase
        .from('pokemon')
        .select('name')
        .eq('name', formName)
        .single();
        
      if (existing) {
        console.log(`⏭️  ${formName} already exists, skipping...`);
        continue;
      }
      
      const pokemonData = await fetchPokemonData(formName);
      
      if (pokemonData) {
        const { error } = await supabase
          .from('pokemon')
          .insert([pokemonData]);
          
        if (error) {
          console.error(`❌ Failed to insert ${formName}:`, error.message);
          errorCount++;
        } else {
          console.log(`✅ Successfully added ${formName} (Gen ${pokemonData.generation}, ${pokemonData.region})`);
          successCount++;
        }
      } else {
        console.log(`❌ Failed to fetch data for ${formName}`);
        errorCount++;
      }
      
      // Rate limiting - wait 100ms between requests
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.error(`❌ Error processing ${formName}:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n🎉 Migration complete!');
  console.log(`✅ Successfully added: ${successCount} forms`);
  console.log(`❌ Errors: ${errorCount} forms`);
  
  if (successCount > 0) {
    console.log('\n🔄 Refreshing materialized view...');
    const { error: refreshError } = await supabase.rpc('refresh_pokemon_type_combinations');
    if (refreshError) {
      console.error('❌ Failed to refresh materialized view:', refreshError);
    } else {
      console.log('✅ Materialized view refreshed successfully');
    }
  }
}

// Run the migration
migrateAllForms().catch(console.error);
