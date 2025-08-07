#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables from both .env and .env.local
config({ path: '.env' });
config({ path: '.env.local' });

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase configuration.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Regional forms that should have their generation corrected
const REGIONAL_FORM_FIXES = [
  // Alolan forms should be Gen 7, not their base form generation
  { name: 'raichu-alola', generation: 7, region: 'alola' },
  { name: 'sandshrew-alola', generation: 7, region: 'alola' },
  { name: 'sandslash-alola', generation: 7, region: 'alola' },
  { name: 'vulpix-alola', generation: 7, region: 'alola' },
  { name: 'ninetales-alola', generation: 7, region: 'alola' },
  { name: 'diglett-alola', generation: 7, region: 'alola' },
  { name: 'dugtrio-alola', generation: 7, region: 'alola' },
  { name: 'meowth-alola', generation: 7, region: 'alola' },
  { name: 'persian-alola', generation: 7, region: 'alola' },
  { name: 'geodude-alola', generation: 7, region: 'alola' },
  { name: 'graveler-alola', generation: 7, region: 'alola' },
  { name: 'golem-alola', generation: 7, region: 'alola' },
  { name: 'grimer-alola', generation: 7, region: 'alola' },
  { name: 'muk-alola', generation: 7, region: 'alola' },
  { name: 'exeggutor-alola', generation: 7, region: 'alola' },
  { name: 'marowak-alola', generation: 7, region: 'alola' },
  
  // Galarian forms should be Gen 8
  { name: 'meowth-galar', generation: 8, region: 'galar' },
  { name: 'ponyta-galar', generation: 8, region: 'galar' },
  { name: 'rapidash-galar', generation: 8, region: 'galar' },
  { name: 'slowpoke-galar', generation: 8, region: 'galar' },
  { name: 'slowbro-galar', generation: 8, region: 'galar' },
  { name: 'farfetchd-galar', generation: 8, region: 'galar' },
  { name: 'weezing-galar', generation: 8, region: 'galar' },
  { name: 'mr-mime-galar', generation: 8, region: 'galar' },
  { name: 'articuno-galar', generation: 8, region: 'galar' },
  { name: 'zapdos-galar', generation: 8, region: 'galar' },
  { name: 'moltres-galar', generation: 8, region: 'galar' },
  { name: 'slowking-galar', generation: 8, region: 'galar' },
  { name: 'corsola-galar', generation: 8, region: 'galar' },
  { name: 'zigzagoon-galar', generation: 8, region: 'galar' },
  { name: 'linoone-galar', generation: 8, region: 'galar' },
  { name: 'darumaka-galar', generation: 8, region: 'galar' },
  { name: 'yamask-galar', generation: 8, region: 'galar' },
  { name: 'stunfisk-galar', generation: 8, region: 'galar' },
  
  // Hisuian forms should be Gen 8 (Legends Arceus era)
  { name: 'growlithe-hisui', generation: 8, region: 'hisui' },
  { name: 'arcanine-hisui', generation: 8, region: 'hisui' },
  { name: 'voltorb-hisui', generation: 8, region: 'hisui' },
  { name: 'electrode-hisui', generation: 8, region: 'hisui' },
  { name: 'typhlosion-hisui', generation: 8, region: 'hisui' },
  { name: 'qwilfish-hisui', generation: 8, region: 'hisui' },
  { name: 'sneasel-hisui', generation: 8, region: 'hisui' },
  { name: 'samurott-hisui', generation: 8, region: 'hisui' },
  { name: 'lilligant-hisui', generation: 8, region: 'hisui' },
  { name: 'zorua-hisui', generation: 8, region: 'hisui' },
  { name: 'zoroark-hisui', generation: 8, region: 'hisui' },
  { name: 'braviary-hisui', generation: 8, region: 'hisui' },
  { name: 'sliggoo-hisui', generation: 8, region: 'hisui' },
  { name: 'goodra-hisui', generation: 8, region: 'hisui' },
  { name: 'avalugg-hisui', generation: 8, region: 'hisui' },
  { name: 'decidueye-hisui', generation: 8, region: 'hisui' }
];

async function fixRegionalGenerations() {
  console.log('🔧 Starting regional form generation fixes...');
  console.log(`📋 Forms to fix: ${REGIONAL_FORM_FIXES.length}`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const fix of REGIONAL_FORM_FIXES) {
    try {
      const { data, error } = await supabase
        .from('pokemon')
        .update({ 
          generation: fix.generation,
          region: fix.region 
        })
        .eq('name', fix.name)
        .select('name, generation, region');
        
      if (error) {
        console.error(`❌ Failed to update ${fix.name}:`, error.message);
        errorCount++;
      } else if (data && data.length > 0) {
        console.log(`✅ Updated ${fix.name}: Gen ${data[0].generation}, ${data[0].region}`);
        successCount++;
      } else {
        console.log(`⚠️  ${fix.name} not found in database`);
        errorCount++;
      }
      
    } catch (error) {
      console.error(`❌ Error updating ${fix.name}:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n🎉 Regional generation fix complete!');
  console.log(`✅ Successfully updated: ${successCount} forms`);
  console.log(`❌ Errors: ${errorCount} forms`);
}

// Run the fix
fixRegionalGenerations().catch(console.error);
