#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

console.log('🔧 Fixing all regional form generations...\n');

// Define the correct generations for each regional suffix
const REGIONAL_FIXES = [
  // Alola Forms (Gen 7) - Sun/Moon
  { suffix: '-alola', correctGeneration: 7, regionName: 'Alola' },
  
  // Galar Forms (Gen 8) - Sword/Shield  
  { suffix: '-galar', correctGeneration: 8, regionName: 'Galar' },
  
  // Hisui Forms (Gen 8) - Legends Arceus
  { suffix: '-hisui', correctGeneration: 8, regionName: 'Hisui' },
  
  // Paldea Forms (Gen 9) - Scarlet/Violet
  { suffix: '-paldea', correctGeneration: 9, regionName: 'Paldea' }
];

let totalFixed = 0;
let totalErrors = 0;

for (const { suffix, correctGeneration, regionName } of REGIONAL_FIXES) {
  console.log(`\n🏮 Fixing ${regionName} forms (Gen ${correctGeneration}):`);
  console.log('─'.repeat(50));
  
  // Get all pokemon with this regional suffix that don't have the correct generation
  const { data: formsToFix, error: selectError } = await supabase
    .from('pokemon')
    .select('name, generation, types')
    .like('name', `%${suffix}`)
    .neq('generation', correctGeneration);
  
  if (selectError) {
    console.error(`❌ Error selecting ${regionName} forms:`, selectError);
    totalErrors++;
    continue;
  }
  
  if (formsToFix.length === 0) {
    console.log(`✅ All ${regionName} forms already have correct generation!`);
    continue;
  }
  
  console.log(`Found ${formsToFix.length} ${regionName} forms to fix:`);
  
  for (const pokemon of formsToFix) {
    const types = pokemon.types.join('/');
    console.log(`   Fixing: ${pokemon.name} (${types}) Gen ${pokemon.generation} → Gen ${correctGeneration}`);
    
    // Update the generation
    const { data: updateResult, error: updateError } = await supabase
      .from('pokemon')
      .update({ generation: correctGeneration })
      .eq('name', pokemon.name)
      .select('name, generation');
    
    if (updateError) {
      console.error(`   ❌ Failed to update ${pokemon.name}:`, updateError);
      totalErrors++;
    } else if (updateResult && updateResult.length > 0) {
      console.log(`   ✅ ${pokemon.name} updated successfully`);
      totalFixed++;
    } else {
      console.error(`   ❌ ${pokemon.name} update affected 0 rows`);
      totalErrors++;
    }
  }
}

console.log('\n📊 FINAL SUMMARY:');
console.log('─'.repeat(40));
console.log(`Total forms fixed: ${totalFixed}`);
console.log(`Total errors: ${totalErrors}`);

if (totalFixed > 0) {
  console.log('\n🎉 SUCCESS! Regional form generations have been updated.');
  console.log('🔍 Run the check script again to verify all fixes.');
} else if (totalErrors > 0) {
  console.log('\n❌ Some fixes failed. Check the errors above.');
} else {
  console.log('\n✅ No fixes needed - all forms already correct.');
}
