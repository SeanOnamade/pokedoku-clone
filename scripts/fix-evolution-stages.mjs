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

async function getEvolutionStageFromAPI(pokemonName) {
  try {
    // Get Pokemon data
    const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${pokemonName}`);
    if (!pokemonResponse.ok) return 'basic';
    
    const pokemon = await pokemonResponse.json();
    
    // Get species data
    const speciesResponse = await fetch(pokemon.species.url);
    if (!speciesResponse.ok) return 'basic';
    
    const species = await speciesResponse.json();
    
    // Get evolution chain
    const evolutionChainResponse = await fetch(species.evolution_chain.url);
    if (!evolutionChainResponse.ok) return 'basic';
    
    const evolutionChain = await evolutionChainResponse.json();
    
    return determineEvolutionStage(pokemonName, evolutionChain.chain);
    
  } catch (error) {
    console.error(`Error getting evolution stage for ${pokemonName}:`, error.message);
    return 'basic';
  }
}

async function fixEvolutionStages() {
  console.log('🔧 Starting evolution stage fixes...');
  
  // Get all Pokemon that need evolution stage fixes
  const { data: allPokemon, error } = await supabase
    .from('pokemon')
    .select('name, evolution_stage')
    .order('name');
    
  if (error) {
    console.error('Error fetching Pokemon:', error);
    return;
  }
  
  console.log(`📋 Found ${allPokemon.length} Pokemon to check`);
  
  let successCount = 0;
  let errorCount = 0;
  let skipCount = 0;
  
  // Process in batches to avoid overwhelming the API
  const batchSize = 10;
  for (let i = 0; i < allPokemon.length; i += batchSize) {
    const batch = allPokemon.slice(i, i + batchSize);
    
    for (const pokemon of batch) {
      try {
        // Skip if evolution stage is already correctly set (not 'basic' for all)
        if (pokemon.evolution_stage && pokemon.evolution_stage !== 'basic') {
          console.log(`⏭️  ${pokemon.name} already has correct stage: ${pokemon.evolution_stage}`);
          skipCount++;
          continue;
        }
        
        console.log(`📥 Checking evolution stage for ${pokemon.name}...`);
        const correctStage = await getEvolutionStageFromAPI(pokemon.name);
        
        if (correctStage !== pokemon.evolution_stage) {
          const { error: updateError } = await supabase
            .from('pokemon')
            .update({ evolution_stage: correctStage })
            .eq('name', pokemon.name);
            
          if (updateError) {
            console.error(`❌ Failed to update ${pokemon.name}:`, updateError.message);
            errorCount++;
          } else {
            console.log(`✅ Updated ${pokemon.name}: ${pokemon.evolution_stage} → ${correctStage}`);
            successCount++;
          }
        } else {
          console.log(`⏭️  ${pokemon.name} already correct: ${correctStage}`);
          skipCount++;
        }
        
        // Rate limiting - wait 200ms between API calls
        await new Promise(resolve => setTimeout(resolve, 200));
        
      } catch (error) {
        console.error(`❌ Error processing ${pokemon.name}:`, error.message);
        errorCount++;
      }
    }
    
    console.log(`📊 Batch ${Math.floor(i/batchSize) + 1} complete. Progress: ${i + batch.length}/${allPokemon.length}`);
  }
  
  console.log('\n🎉 Evolution stage fix complete!');
  console.log(`✅ Successfully updated: ${successCount} Pokemon`);
  console.log(`⏭️  Already correct: ${skipCount} Pokemon`);
  console.log(`❌ Errors: ${errorCount} Pokemon`);
}

// Run the fix
fixEvolutionStages().catch(console.error);
