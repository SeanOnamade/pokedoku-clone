import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.local' });
config({ path: '.env' });
config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixRegionalAndMegaEvolutionStages() {
  console.log('🔧 Fixing evolution stages for regional forms and mega evolutions...');
  
  // Get all Pokemon with null evolution stages
  const { data: nullStages, error: nullError } = await supabase
    .from('pokemon')
    .select('name, evolution_stage')
    .is('evolution_stage', null);
    
  if (nullError) {
    console.error('❌ Error fetching null stages:', nullError);
    return;
  }
  
  console.log(`📊 Found ${nullStages.length} Pokemon with null evolution stages`);
  
  let fixed = 0;
  let skipped = 0;
  
  for (const pokemon of nullStages) {
    // Extract base name (everything before first hyphen)
    const baseName = pokemon.name.split('-')[0];
    
    if (baseName === pokemon.name) {
      // This is already a base form, skip
      skipped++;
      continue;
    }
    
    // Get the base form's evolution stage
    const { data: baseForm, error: baseError } = await supabase
      .from('pokemon')
      .select('evolution_stage')
      .eq('name', baseName)
      .single();
      
    if (baseError || !baseForm || !baseForm.evolution_stage) {
      console.log(`⚠️  Could not find base form "${baseName}" for "${pokemon.name}"`);
      skipped++;
      continue;
    }
    
    // Update the variant with the base form's evolution stage
    const { error: updateError } = await supabase
      .from('pokemon')
      .update({ evolution_stage: baseForm.evolution_stage })
      .eq('name', pokemon.name);
      
    if (updateError) {
      console.error(`❌ Error updating ${pokemon.name}:`, updateError);
    } else {
      console.log(`✅ ${pokemon.name} → evolution_stage: "${baseForm.evolution_stage}" (copied from ${baseName})`);
      fixed++;
    }
  }
  
  console.log(`\n🎉 Fixed ${fixed} Pokemon, skipped ${skipped}`);
  
  // Verify the fixes for the Pokemon you mentioned
  console.log('\n🔍 Verifying specific fixes:');
  const testPokemon = ['decidueye-hisui', 'sceptile-mega', 'exeggutor-alola'];
  
  const { data: verified, error: verifyError } = await supabase
    .from('pokemon')
    .select('name, evolution_stage')
    .in('name', testPokemon);
    
  if (!verifyError && verified) {
    verified.forEach(p => {
      const status = p.evolution_stage === 'final' ? '✅' : '❌';
      console.log(`  ${status} ${p.name}: "${p.evolution_stage}"`);
    });
  }
}

fixRegionalAndMegaEvolutionStages().catch(console.error);
