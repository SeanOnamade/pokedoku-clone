import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
// Use SERVICE_ROLE_KEY instead of ANON_KEY to bypass RLS
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase configuration. Need SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  console.log('💡 The SERVICE_ROLE_KEY bypasses RLS policies and allows updates');
  console.log('   You can find it in Supabase Dashboard → Settings → API → service_role key');
  process.exit(1);
}

// Create client with service role key (bypasses RLS)
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Rate limiting
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Properly determine evolution stage from PokeAPI evolution chain
 * 
 * Rules:
 * - basic: Single-stage Pokemon (cannot evolve, has no pre-evolution)
 * - first: First stage of evolution line (can evolve, has no pre-evolution)
 * - second: Middle stage (has pre-evolution, can evolve further)
 * - final: Final stage (has pre-evolution, cannot evolve further)
 */
function determineEvolutionStage(pokemonName, chain) {
  // Build a complete map of the evolution chain
  const chainData = buildEvolutionMap(chain);
  
  // Find our Pokemon in the chain
  const pokemon = chainData.find(p => p.name === pokemonName);
  if (!pokemon) {
    console.log(`⚠️ ${pokemonName} not found in evolution chain, defaulting to basic`);
    return 'basic';
  }
  
  // Determine stage based on position and chain length
  const { hasPreEvolution, canEvolve, chainLength } = pokemon;
  
  if (!hasPreEvolution && !canEvolve) {
    // Single-stage Pokemon (like Rayquaza, Ditto, etc.)
    return 'basic';
  } else if (!hasPreEvolution && canEvolve) {
    // First stage of evolution line (like Charmander, Pichu, Magikarp)
    return 'first';
  } else if (hasPreEvolution && canEvolve) {
    // Middle stage (like Charmeleon, Pikachu)
    return 'second';
  } else if (hasPreEvolution && !canEvolve) {
    // Final stage (like Charizard, Raichu, Gyarados)
    return 'final';
  }
  
  // Fallback
  return 'basic';
}

/**
 * Build a complete map of the evolution chain with relationships
 */
function buildEvolutionMap(chain) {
  const result = [];
  
  function traverse(node, hasPreEvolution = false) {
    const canEvolve = node.evolves_to && node.evolves_to.length > 0;
    
    result.push({
      name: node.species.name,
      hasPreEvolution,
      canEvolve,
      node
    });
    
    // Process all evolutions
    if (canEvolve) {
      for (const evolution of node.evolves_to) {
        traverse(evolution, true);
      }
    }
  }
  
  traverse(chain);
  return result;
}

async function getEvolutionStageFromAPI(pokemonName) {
  try {
    console.log(`📡 Fetching evolution data for ${pokemonName}...`);
    
    // Get Pokemon data
    const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonName}`);
    if (!pokemonResponse.ok) {
      console.log(`❌ Pokemon API call failed for ${pokemonName}`);
      return 'basic';
    }
    
    const pokemon = await pokemonResponse.json();
    
    // Get species data
    const speciesResponse = await fetch(pokemon.species.url);
    if (!speciesResponse.ok) {
      console.log(`❌ Species API call failed for ${pokemonName}`);
      return 'basic';
    }
    
    const species = await speciesResponse.json();
    
    // Get evolution chain
    const evolutionChainResponse = await fetch(species.evolution_chain.url);
    if (!evolutionChainResponse.ok) {
      console.log(`❌ Evolution chain API call failed for ${pokemonName}`);
      return 'basic';
    }
    
    const evolutionChain = await evolutionChainResponse.json();
    
    return determineEvolutionStage(pokemonName, evolutionChain.chain);
    
  } catch (error) {
    console.error(`❌ Error getting evolution stage for ${pokemonName}:`, error.message);
    return 'basic';
  }
}

async function fixAllEvolutionStages() {
  console.log('🔧 Starting PROPER evolution stage fixes...');
  console.log('📋 This will fix ALL Pokemon in the database\n');
  
  // Get all Pokemon from database
  const { data: allPokemon, error } = await supabase
    .from('pokemon')
    .select('name, evolution_stage, id')
    .order('id');
    
  if (error) {
    console.error('❌ Failed to fetch Pokemon from database:', error);
    return;
  }
  
  console.log(`📊 Found ${allPokemon.length} Pokemon to process`);
  
  let successCount = 0;
  let errorCount = 0;
  let unchangedCount = 0;
  let updatedCount = 0;
  
  for (let i = 0; i < allPokemon.length; i++) {
    const pokemon = allPokemon[i];
    
    try {
      console.log(`\n[${i + 1}/${allPokemon.length}] Processing ${pokemon.name}...`);
      
      // Get correct evolution stage from API
      const correctStage = await getEvolutionStageFromAPI(pokemon.name);
      
      if (correctStage === pokemon.evolution_stage) {
        console.log(`✅ ${pokemon.name}: ${correctStage} (no change needed)`);
        unchangedCount++;
      } else {
        // Update in database
        const { error: updateError } = await supabase
          .from('pokemon')
          .update({ evolution_stage: correctStage })
          .eq('id', pokemon.id);
          
        if (updateError) {
          console.error(`❌ Failed to update ${pokemon.name}:`, updateError.message);
          errorCount++;
        } else {
          console.log(`🔄 ${pokemon.name}: ${pokemon.evolution_stage} → ${correctStage}`);
          updatedCount++;
        }
      }
      
      successCount++;
      
      // Rate limiting - be nice to PokeAPI
      if (i < allPokemon.length - 1) {
        await delay(100); // 100ms delay between requests
      }
      
    } catch (error) {
      console.error(`❌ Error processing ${pokemon.name}:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n🎉 Evolution stage fix complete!');
  console.log(`✅ Successfully processed: ${successCount} Pokemon`);
  console.log(`🔄 Updated: ${updatedCount} Pokemon`);
  console.log(`➡️ Unchanged: ${unchangedCount} Pokemon`);
  console.log(`❌ Errors: ${errorCount} Pokemon`);
  
  // Show examples of each stage
  console.log('\n📚 Final stage distribution:');
  await showStageDistribution();
}

async function showStageDistribution() {
  const { data: stages, error } = await supabase
    .from('pokemon')
    .select('evolution_stage')
    .not('evolution_stage', 'is', null);
    
  if (error) {
    console.error('Error fetching stage distribution:', error);
    return;
  }
  
  const stageCounts = {};
  stages.forEach(p => {
    stageCounts[p.evolution_stage] = (stageCounts[p.evolution_stage] || 0) + 1;
  });
  
  for (const [stage, count] of Object.entries(stageCounts)) {
    console.log(`  ${stage}: ${count} Pokemon`);
    
    // Show examples
    const { data: examples } = await supabase
      .from('pokemon')
      .select('name, display_name')
      .eq('evolution_stage', stage)
      .limit(5);
      
    if (examples) {
      const exampleNames = examples.map(p => p.display_name || p.name).join(', ');
      console.log(`    Examples: ${exampleNames}`);
    }
  }
}

// Test with specific examples first
async function testEvolutionLogic() {
  console.log('🧪 Testing evolution logic with known examples...\n');
  
  const testCases = [
    { name: 'rayquaza', expected: 'basic' },    // Single-stage legendary
    { name: 'ditto', expected: 'basic' },       // Single-stage normal
    { name: 'charmander', expected: 'first' },  // First in 3-stage line
    { name: 'charmeleon', expected: 'second' }, // Middle in 3-stage line
    { name: 'charizard', expected: 'final' },   // Final in 3-stage line
    { name: 'pichu', expected: 'first' },       // First in 3-stage line
    { name: 'pikachu', expected: 'second' },    // Middle in 3-stage line
    { name: 'raichu', expected: 'final' },      // Final in 3-stage line
    { name: 'magikarp', expected: 'first' },    // First in 2-stage line
    { name: 'gyarados', expected: 'final' }     // Final in 2-stage line
  ];
  
  for (const testCase of testCases) {
    const result = await getEvolutionStageFromAPI(testCase.name);
    const status = result === testCase.expected ? '✅' : '❌';
    console.log(`${status} ${testCase.name}: got '${result}', expected '${testCase.expected}'`);
    
    if (result !== testCase.expected) {
      console.log(`   🔍 This needs investigation!`);
    }
    
    await delay(200); // Be nice to PokeAPI
  }
}

// Main execution
async function main() {
  console.log('🎯 Pokemon Evolution Stage Fixer (Proper Logic)');
  console.log('===============================================\n');
  
  // First test the logic
  await testEvolutionLogic();
  
  console.log('\n' + '='.repeat(50));
  console.log('If the test results look good, proceeding with full fix...\n');
  
  // Then fix all Pokemon
  await fixAllEvolutionStages();
}

main().catch(console.error);
