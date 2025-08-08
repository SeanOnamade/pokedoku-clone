import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables from .env.local
config({ path: '.env.local' });
// Also try other possible env files
config({ path: '.env' });
config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Make sure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkSpecificPokemon() {
  // Check the Pokemon mentioned in the issue
  const problematicPokemon = ['lunatone', 'unown', 'solrock', 'ditto', 'kangaskhan', 'pinsir', 'tauros'];
  
  console.log('🔍 Checking specific Pokemon that should be "basic" but might be incorrectly marked:');
  
  const { data, error } = await supabase
    .from('pokemon')
    .select('name, evolution_stage')
    .in('name', problematicPokemon)
    .order('name');
    
  if (error) {
    console.error('❌ Error fetching Pokemon:', error);
    return;
  }
  
  console.log('\n📊 Current database values:');
  data.forEach(pokemon => {
    const status = pokemon.evolution_stage === 'basic' ? '✅' : '❌';
    console.log(`  ${status} ${pokemon.name}: ${pokemon.evolution_stage} (should be: basic)`);
  });
  
  // Check some that should be "first"
  const shouldBeFirst = ['charmander', 'pichu', 'magikarp', 'bulbasaur'];
  
  console.log('\n🔍 Checking Pokemon that should be "first":');
  
  const { data: firstData, error: firstError } = await supabase
    .from('pokemon')
    .select('name, evolution_stage')
    .in('name', shouldBeFirst)
    .order('name');
    
  if (firstError) {
    console.error('❌ Error fetching first stage Pokemon:', firstError);
    return;
  }
  
  console.log('\n📊 First stage Pokemon:');
  firstData.forEach(pokemon => {
    const status = pokemon.evolution_stage === 'first' ? '✅' : '❌';
    console.log(`  ${status} ${pokemon.name}: ${pokemon.evolution_stage} (should be: first)`);
  });
  
  // Check evolution stage distribution
  console.log('\n🔍 Overall evolution stage distribution:');
  
  const { data: stageData, error: stageError } = await supabase
    .from('pokemon')
    .select('evolution_stage')
    .not('evolution_stage', 'is', null);
    
  if (stageError) {
    console.error('❌ Error fetching stage distribution:', stageError);
    return;
  }
  
  const distribution = {};
  stageData.forEach(p => {
    const stage = p.evolution_stage || 'null';
    distribution[stage] = (distribution[stage] || 0) + 1;
  });
  
  console.log('\n📊 Evolution stage counts:');
  Object.entries(distribution).forEach(([stage, count]) => {
    console.log(`  ${stage}: ${count}`);
  });
}

checkSpecificPokemon().catch(console.error);
