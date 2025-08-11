import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkBSTIssue() {
  console.log('🔍 CHECKING BST ISSUE');
  console.log('==================\n');
  
  // Check the recently added Pokemon
  const recentlyAdded = [
    'kyogre-primal', 'groudon-primal', 'morpeko-hangry',
    'zacian-crowned', 'zamazenta-crowned',
    'ogerpon-wellspring-mask', 'ogerpon-hearthflame-mask', 'ogerpon-cornerstone-mask'
  ];
  
  console.log('📊 Checking recently added Pokemon BSTs:');
  
  for (const pokemonName of recentlyAdded) {
    const { data: pokemon, error } = await supabase
      .from('pokemon')
      .select('name, pokedex_number, base_stats')
      .eq('name', pokemonName)
      .single();
      
    if (error || !pokemon) {
      console.log(`   ❌ ${pokemonName} - Not found`);
      continue;
    }
    
    console.log(`\n📋 ${pokemon.name} (#${pokemon.pokedex_number}):`);
    console.log(`   base_stats structure:`, typeof pokemon.base_stats, pokemon.base_stats);
    
    if (pokemon.base_stats && typeof pokemon.base_stats === 'object') {
      const stats = pokemon.base_stats;
      const bst = (stats.hp || 0) + (stats.attack || 0) + (stats.defense || 0) + 
                  (stats['special-attack'] || 0) + (stats['special-defense'] || 0) + (stats.speed || 0);
      console.log(`   Calculated BST: ${bst}`);
      console.log(`   Individual stats:`, stats);
    } else {
      console.log(`   ❌ Invalid base_stats structure`);
    }
  }
  
  // Check the Pokemon table structure
  console.log('\n📊 Checking if there\'s a separate BST column...');
  const { data: samplePokemon, error: sampleError } = await supabase
    .from('pokemon')
    .select('*')
    .eq('name', 'pikachu')
    .single();
    
  if (!sampleError && samplePokemon) {
    console.log('\n📋 Sample Pokemon (Pikachu) columns:');
    Object.keys(samplePokemon).forEach(key => {
      if (key.toLowerCase().includes('bst') || key.toLowerCase().includes('stat')) {
        console.log(`   ${key}: ${samplePokemon[key]}`);
      }
    });
  }
}

checkBSTIssue().catch(console.error);
