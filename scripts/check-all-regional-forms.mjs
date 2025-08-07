#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

console.log('🔍 Checking all regional forms in the database...\n');

// Query for all regional forms
const { data: regionalForms, error } = await supabase
  .from('pokemon')
  .select('name, generation, region, types')
  .or('name.ilike.%-alola,name.ilike.%-galar,name.ilike.%-hisui,name.ilike.%-paldea')
  .order('name');

if (error) {
  console.error('❌ Error fetching regional forms:', error);
  process.exit(1);
}

console.log(`Found ${regionalForms.length} regional forms:\n`);

// Group by region for easier analysis
const byRegion = {};
regionalForms.forEach(pokemon => {
  if (pokemon.name.includes('-alola')) byRegion.alola = (byRegion.alola || []).concat(pokemon);
  else if (pokemon.name.includes('-galar')) byRegion.galar = (byRegion.galar || []).concat(pokemon);
  else if (pokemon.name.includes('-hisui')) byRegion.hisui = (byRegion.hisui || []).concat(pokemon);
  else if (pokemon.name.includes('-paldea')) byRegion.paldea = (byRegion.paldea || []).concat(pokemon);
});

// Expected generations for each region
const EXPECTED_GENERATIONS = {
  alola: 7,   // Sun/Moon
  galar: 8,   // Sword/Shield  
  hisui: 8,   // Legends Arceus (still Gen 8)
  paldea: 9   // Scarlet/Violet
};

let issuesFound = 0;

for (const [regionSuffix, expectedGen] of Object.entries(EXPECTED_GENERATIONS)) {
  const forms = byRegion[regionSuffix] || [];
  if (forms.length === 0) continue;
  
  console.log(`\n🏮 ${regionSuffix.toUpperCase()} FORMS (should be Gen ${expectedGen}):`);
  console.log('─'.repeat(60));
  
  forms.forEach(pokemon => {
    const isCorrect = pokemon.generation === expectedGen;
    const status = isCorrect ? '✅' : '❌';
    const types = pokemon.types.join('/');
    
    console.log(`${status} ${pokemon.name.padEnd(25)} | Gen ${pokemon.generation} | ${types}`);
    
    if (!isCorrect) issuesFound++;
  });
}

console.log('\n📊 SUMMARY:');
console.log('─'.repeat(40));
console.log(`Total regional forms found: ${regionalForms.length}`);
console.log(`Issues found: ${issuesFound}`);

if (issuesFound > 0) {
  console.log('\n🔧 Issues need to be fixed! Run the fix script next.');
} else {
  console.log('\n🎉 All regional forms have correct generations!');
}
