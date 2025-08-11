import fetch from 'node-fetch';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function checkMissingEvolutionData() {
  console.log('🔍 Checking PokeAPI evolution data for missing Pokemon...\n');
  
  // Get the 64 Pokemon missing evolution data
  const { data: missingPokemon, error } = await supabase
    .from('pokemon')
    .select('name, pokedex_number')
    .is('evolution_chain_id', null)
    .order('pokedex_number');
    
  if (error) {
    console.error('Error:', error);
    return;
  }
  
  console.log(`Found ${missingPokemon.length} Pokemon missing evolution data\n`);
  
  let foundData = 0;
  let notFound = 0;
  const results = [];
  
  // Check each Pokemon
  for (const pokemon of missingPokemon) {
    try {
      console.log(`Checking ${pokemon.name}...`);
      
      // Get species data from PokeAPI
      const speciesResponse = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${pokemon.name}/`);
      
      if (speciesResponse.ok) {
        const speciesData = await speciesResponse.json();
        const evolutionChainUrl = speciesData.evolution_chain?.url;
        
        if (evolutionChainUrl) {
          const chainId = evolutionChainUrl.split('/').slice(-2, -1)[0];
          console.log(`  ✅ Found evolution chain ID: ${chainId}`);
          
          // Get the evolution chain details
          const chainResponse = await fetch(evolutionChainUrl);
          if (chainResponse.ok) {
            const chainData = await chainResponse.json();
            
            // Extract all Pokemon names in this chain
            const chainPokemon = [];
            const traverse = (node) => {
              chainPokemon.push(node.species.name);
              node.evolves_to.forEach(traverse);
            };
            traverse(chainData.chain);
            
            results.push({
              pokemon: pokemon.name,
              pokedex_number: pokemon.pokedex_number,
              chain_id: chainId,
              chain_pokemon: chainPokemon
            });
            
            console.log(`  📋 Chain includes: ${chainPokemon.join(' → ')}`);
            foundData++;
          }
        } else {
          console.log(`  ❌ No evolution chain found`);
          notFound++;
        }
      } else if (speciesResponse.status === 404) {
        console.log(`  ❌ Pokemon not found in PokeAPI`);
        notFound++;
      } else {
        console.log(`  ⚠️  API error: ${speciesResponse.status}`);
      }
      
      // Rate limit delay
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (err) {
      console.error(`  💥 Error checking ${pokemon.name}:`, err.message);
      notFound++;
    }
    
    console.log();
  }
  
  console.log(`📊 Final Results:`);
  console.log(`   ✅ Found evolution data: ${foundData}`);
  console.log(`   ❌ No evolution data: ${notFound}`);
  console.log(`   📈 Success rate: ${Math.round((foundData / missingPokemon.length) * 100)}%`);
  
  if (results.length > 0) {
    console.log(`\n🔗 Evolution chains found:`);
    results.forEach(r => {
      console.log(`   #${r.pokedex_number.toString().padStart(4, '0')}: ${r.pokemon.padEnd(25)} → Chain ${r.chain_id} [${r.chain_pokemon.join(', ')}]`);
    });
    
    // Group by chain ID to see patterns
    const chainGroups = {};
    results.forEach(r => {
      if (!chainGroups[r.chain_id]) chainGroups[r.chain_id] = [];
      chainGroups[r.chain_id].push(r.pokemon);
    });
    
    console.log(`\n📊 Chains by ID:`);
    Object.entries(chainGroups).forEach(([chainId, pokemon]) => {
      console.log(`   Chain ${chainId}: ${pokemon.join(', ')}`);
    });
  }
}

checkMissingEvolutionData().catch(console.error);
