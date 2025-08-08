import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.local' });
config({ path: '.env' });
config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixSkippedPokemon() {
  console.log('🔧 Fixing the 3 skipped Pokemon...');
  
  // Check what happened with each one
  const skippedPokemon = [
    { name: 'venusaur-mega', baseName: 'venusaur', expectedStage: 'final' },
    { name: 'meloetta-pirouette', baseName: 'meloetta', expectedStage: 'basic' },
    { name: 'mr-mime-galar', baseName: 'mr-mime', expectedStage: 'second' } // Based on your note
  ];
  
  for (const pokemon of skippedPokemon) {
    console.log(`\n🔍 Checking ${pokemon.name}:`);
    
    // Check if the Pokemon exists
    const { data: exists, error: existsError } = await supabase
      .from('pokemon')
      .select('name, evolution_stage')
      .eq('name', pokemon.name)
      .single();
      
    if (existsError) {
      console.log(`  ❌ ${pokemon.name} not found in database`);
      continue;
    }
    
    console.log(`  📍 Current evolution_stage: "${exists.evolution_stage}"`);
    
    // Check if base name exists
    const { data: baseExists, error: baseError } = await supabase
      .from('pokemon')
      .select('name, evolution_stage')
      .eq('name', pokemon.baseName)
      .single();
      
    if (baseError) {
      console.log(`  ⚠️  Base form "${pokemon.baseName}" not found`);
      
      // For these special cases, set manually
      console.log(`  🔧 Setting manually to "${pokemon.expectedStage}"`);
      
      const { error: updateError } = await supabase
        .from('pokemon')
        .update({ evolution_stage: pokemon.expectedStage })
        .eq('name', pokemon.name);
        
      if (updateError) {
        console.error(`  ❌ Error updating ${pokemon.name}:`, updateError);
      } else {
        console.log(`  ✅ ${pokemon.name} → evolution_stage: "${pokemon.expectedStage}"`);
      }
    } else {
      console.log(`  📍 Base form "${pokemon.baseName}" stage: "${baseExists.evolution_stage}"`);
      
      // Copy from base form
      const { error: updateError } = await supabase
        .from('pokemon')
        .update({ evolution_stage: baseExists.evolution_stage })
        .eq('name', pokemon.name);
        
      if (updateError) {
        console.error(`  ❌ Error updating ${pokemon.name}:`, updateError);
      } else {
        console.log(`  ✅ ${pokemon.name} → evolution_stage: "${baseExists.evolution_stage}" (copied from base)`);
      }
    }
  }
  
  // Special case: Check all Pokemon with "mr-" prefix
  console.log('\n🔍 Checking all Mr. Mime variants:');
  
  const { data: mrPokemon, error: mrError } = await supabase
    .from('pokemon')
    .select('name, evolution_stage')
    .like('name', 'mr-%');
    
  if (!mrError && mrPokemon) {
    mrPokemon.forEach(p => {
      console.log(`  📍 ${p.name}: "${p.evolution_stage}"`);
    });
  }
  
  console.log('\n🎉 Finished fixing skipped Pokemon!');
}

fixSkippedPokemon().catch(console.error);
