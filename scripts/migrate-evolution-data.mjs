import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in environment variables');
  process.exit(1);
}

console.log('🔑 Using service role key:', supabaseKey.includes('service_role') ? 'YES' : 'NO (using anon key)');

const supabase = createClient(supabaseUrl, supabaseKey);

// Cache for evolution chains to avoid duplicate API calls
const evolutionChainCache = new Map();

async function fetchEvolutionChain(chainId) {
  if (evolutionChainCache.has(chainId)) {
    return evolutionChainCache.get(chainId);
  }

  try {
    const response = await fetch(`https://pokeapi.co/api/v2/evolution-chain/${chainId}/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch evolution chain ${chainId}: ${response.status}`);
    }
    
    const data = await response.json();
    evolutionChainCache.set(chainId, data);
    return data;
  } catch (error) {
    console.error(`❌ Error fetching evolution chain ${chainId}:`, error.message);
    return null;
  }
}

async function fetchPokemonSpecies(pokemonName) {
  try {
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${pokemonName}/`);
    if (!response.ok) {
      throw new Error(`Failed to fetch species for ${pokemonName}: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`❌ Error fetching species for ${pokemonName}:`, error.message);
    return null;
  }
}

function parseEvolutionChain(chain) {
  const evolutions = [];
  
  const traverse = (node, level = 0) => {
    // Extract evolution details
    const evolutionDetails = node.evolution_details && node.evolution_details.length > 0 
      ? node.evolution_details[0] 
      : null;
    
    const evolution = {
      name: node.species.name,
      level: level,
      evolution_details: evolutionDetails,
      trigger: evolutionDetails?.trigger?.name || (level === 0 ? 'base' : 'unknown'),
      min_level: evolutionDetails?.min_level || null,
      item: evolutionDetails?.item?.name || null,
      location: evolutionDetails?.location?.name || null,
      time_of_day: evolutionDetails?.time_of_day || null,
      known_move: evolutionDetails?.known_move?.name || null,
      known_move_type: evolutionDetails?.known_move_type?.name || null,
      minimum_happiness: evolutionDetails?.min_happiness || null,
      minimum_beauty: evolutionDetails?.min_beauty || null,
      minimum_affection: evolutionDetails?.min_affection || null,
      relative_physical_stats: evolutionDetails?.relative_physical_stats || null,
      party_species: evolutionDetails?.party_species?.name || null,
      party_type: evolutionDetails?.party_type?.name || null,
      trade_species: evolutionDetails?.trade_species?.name || null,
      needs_overworld_rain: evolutionDetails?.needs_overworld_rain || false,
      turn_upside_down: evolutionDetails?.turn_upside_down || false,
      gender: evolutionDetails?.gender || null
    };
    
    evolutions.push(evolution);
    
    // Recursively process all evolution paths
    if (node.evolves_to && node.evolves_to.length > 0) {
      node.evolves_to.forEach(childNode => traverse(childNode, level + 1));
    }
  };
  
  traverse(chain);
  return evolutions;
}

async function migrateEvolutionData() {
  console.log('🧬 Starting Pokemon evolution data migration...\n');

  try {
    // First, get all Pokemon from our database
    console.log('📋 Fetching all Pokemon from database...');
    const { data: allPokemon, error: fetchError } = await supabase
      .from('pokemon')
      .select('name, pokedex_number')
      .order('pokedex_number');

    if (fetchError) {
      throw new Error(`Failed to fetch Pokemon: ${fetchError.message}`);
    }

    console.log(`📊 Found ${allPokemon.length} Pokemon in database\n`);

    let processed = 0;
    let errors = 0;
    let skipped = 0;

    // Process Pokemon in batches to avoid overwhelming the API
    const batchSize = 10;
    for (let i = 0; i < allPokemon.length; i += batchSize) {
      const batch = allPokemon.slice(i, i + batchSize);
      
      console.log(`🔄 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(allPokemon.length / batchSize)} (Pokemon ${i + 1}-${Math.min(i + batchSize, allPokemon.length)})`);

      for (const pokemon of batch) {
        try {
          // Fetch species data to get evolution chain ID
          const speciesData = await fetchPokemonSpecies(pokemon.name);
          if (!speciesData) {
            console.log(`⚠️  Skipping ${pokemon.name} - could not fetch species data`);
            skipped++;
            continue;
          }

          const chainId = speciesData.evolution_chain.url.split('/').slice(-2, -1)[0];
          
          // Fetch evolution chain data
          const evolutionChain = await fetchEvolutionChain(parseInt(chainId));
          if (!evolutionChain) {
            console.log(`⚠️  Skipping ${pokemon.name} - could not fetch evolution chain`);
            skipped++;
            continue;
          }

          // Parse evolution chain to find this Pokemon's evolution details
          const evolutions = parseEvolutionChain(evolutionChain.chain);
          const pokemonEvolution = evolutions.find(evo => evo.name === pokemon.name);

          if (!pokemonEvolution) {
            console.log(`⚠️  Skipping ${pokemon.name} - not found in evolution chain`);
            skipped++;
            continue;
          }

          // Prepare evolution conditions object
          const evolutionConditions = {
            trigger: pokemonEvolution.trigger,
            min_level: pokemonEvolution.min_level,
            item: pokemonEvolution.item,
            location: pokemonEvolution.location,
            time_of_day: pokemonEvolution.time_of_day,
            known_move: pokemonEvolution.known_move,
            known_move_type: pokemonEvolution.known_move_type,
            minimum_happiness: pokemonEvolution.minimum_happiness,
            minimum_beauty: pokemonEvolution.minimum_beauty,
            minimum_affection: pokemonEvolution.minimum_affection,
            relative_physical_stats: pokemonEvolution.relative_physical_stats,
            party_species: pokemonEvolution.party_species,
            party_type: pokemonEvolution.party_type,
            trade_species: pokemonEvolution.trade_species,
            needs_overworld_rain: pokemonEvolution.needs_overworld_rain,
            turn_upside_down: pokemonEvolution.turn_upside_down,
            gender: pokemonEvolution.gender
          };

          // Update Pokemon with evolution data
          const { data: updateData, error: updateError } = await supabase
            .from('pokemon')
            .update({
              evolution_chain_id: parseInt(chainId),
              evolution_conditions: evolutionConditions,
              evolution_trigger: pokemonEvolution.trigger,
              evolution_item: pokemonEvolution.item,
              evolution_min_level: pokemonEvolution.min_level
            })
            .eq('name', pokemon.name)
            .select('name');

          if (updateError) {
            console.error(`❌ Error updating ${pokemon.name}:`, updateError.message);
            errors++;
          } else if (!updateData || updateData.length === 0) {
            console.error(`❌ No Pokemon found with name: ${pokemon.name}`);
            errors++;
          } else {
            console.log(`✅ Updated ${pokemon.name} (Chain: ${chainId}, Trigger: ${pokemonEvolution.trigger})`);
            processed++;
          }

          // Small delay to be respectful to the API
          await new Promise(resolve => setTimeout(resolve, 100));

        } catch (error) {
          console.error(`❌ Error processing ${pokemon.name}:`, error.message);
          errors++;
        }
      }

      // Longer delay between batches
      if (i + batchSize < allPokemon.length) {
        console.log('⏱️  Waiting 2 seconds before next batch...\n');
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    console.log('\n🎉 Evolution data migration complete!');
    console.log(`✅ Successfully processed: ${processed} Pokemon`);
    console.log(`⚠️  Skipped: ${skipped} Pokemon`);
    console.log(`❌ Errors: ${errors} Pokemon`);

    // Show some statistics
    const { data: stats } = await supabase
      .from('pokemon')
      .select('evolution_trigger')
      .not('evolution_trigger', 'is', null);

    if (stats) {
      const triggerCounts = stats.reduce((acc, pokemon) => {
        acc[pokemon.evolution_trigger] = (acc[pokemon.evolution_trigger] || 0) + 1;
        return acc;
      }, {});

      console.log('\n📊 Evolution trigger statistics:');
      Object.entries(triggerCounts)
        .sort(([,a], [,b]) => b - a)
        .forEach(([trigger, count]) => {
          console.log(`   ${trigger}: ${count} Pokemon`);
        });
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateEvolutionData();
