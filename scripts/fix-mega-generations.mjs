#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Map Mega evolutions to their base Pokemon's original generation
const MEGA_GENERATION_FIXES = [
  // Gen 1 Megas
  { name: 'charizard-mega-x', generation: 1 },
  { name: 'charizard-mega-y', generation: 1 },
  { name: 'venusaur-mega', generation: 1 },
  { name: 'blastoise-mega', generation: 1 },
  { name: 'alakazam-mega', generation: 1 },
  { name: 'mewtwo-mega-x', generation: 1 },
  { name: 'mewtwo-mega-y', generation: 1 },
  { name: 'aerodactyl-mega', generation: 1 },
  { name: 'gyarados-mega', generation: 1 },
  { name: 'pinsir-mega', generation: 1 },
  
  // Gen 2 Megas
  { name: 'ampharos-mega', generation: 2 },
  { name: 'steelix-mega', generation: 2 },
  { name: 'scizor-mega', generation: 2 },
  { name: 'heracross-mega', generation: 2 },
  { name: 'houndoom-mega', generation: 2 },
  { name: 'tyranitar-mega', generation: 2 },
  
  // Gen 3 Megas
  { name: 'sceptile-mega', generation: 3 },
  { name: 'blaziken-mega', generation: 3 },
  { name: 'swampert-mega', generation: 3 },
  { name: 'gardevoir-mega', generation: 3 },
  { name: 'sableye-mega', generation: 3 },
  { name: 'mawile-mega', generation: 3 },
  { name: 'aggron-mega', generation: 3 },
  { name: 'medicham-mega', generation: 3 },
  { name: 'manectric-mega', generation: 3 },
  { name: 'sharpedo-mega', generation: 3 },
  { name: 'camerupt-mega', generation: 3 },
  { name: 'altaria-mega', generation: 3 },
  { name: 'banette-mega', generation: 3 },
  { name: 'absol-mega', generation: 3 },
  { name: 'glalie-mega', generation: 3 },
  { name: 'rayquaza-mega', generation: 3 },
  { name: 'latios-mega', generation: 3 },
  { name: 'latias-mega', generation: 3 },
  
  // Gen 4 Megas
  { name: 'garchomp-mega', generation: 4 },
  { name: 'lucario-mega', generation: 4 },
  { name: 'abomasnow-mega', generation: 4 },
  { name: 'gallade-mega', generation: 4 },
  
  // Gen 5 Megas
  { name: 'audino-mega', generation: 5 },
  
  // Gen 6 Megas (actually introduced in Gen 6)
  { name: 'diancie-mega', generation: 6 },
  { name: 'lopunny-mega', generation: 4 } // Lopunny is Gen 4, not 6
];

async function fixMegaGenerations() {
  console.log('🔧 Fixing Mega Evolution generations to match their base Pokemon...');
  console.log('💡 Logic: Mega Charizard should be Gen 1 (when Charizard was introduced)');
  console.log(`📋 Megas to fix: ${MEGA_GENERATION_FIXES.length}\n`);
  
  let successCount = 0;
  let errorCount = 0;
  let notFoundCount = 0;
  
  for (const fix of MEGA_GENERATION_FIXES) {
    try {
      // Get current state first
      const { data: current } = await supabase
        .from('pokemon')
        .select('name, generation')
        .eq('name', fix.name)
        .single();
        
      if (!current) {
        console.log(`⚠️  ${fix.name} not found in database`);
        notFoundCount++;
        continue;
      }
      
      if (current.generation === fix.generation) {
        console.log(`⏭️  ${fix.name} already Gen ${fix.generation}`);
        continue;
      }
      
      // Update the generation
      const { data, error } = await supabase
        .from('pokemon')
        .update({ generation: fix.generation })
        .eq('name', fix.name)
        .select('name, generation');
        
      if (error) {
        console.error(`❌ Failed to update ${fix.name}:`, error.message);
        errorCount++;
      } else if (data && data.length > 0) {
        console.log(`✅ ${fix.name}: Gen ${current.generation} → Gen ${data[0].generation}`);
        successCount++;
      }
      
    } catch (error) {
      console.error(`❌ Error updating ${fix.name}:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n🎉 Mega generation fix complete!');
  console.log(`✅ Successfully updated: ${successCount} Megas`);
  console.log(`⚠️  Not found: ${notFoundCount} Megas`);
  console.log(`❌ Errors: ${errorCount} Megas`);
  
  console.log('\n📚 Examples of fixed generations:');
  console.log('• Charizard-Mega-X: Now Gen 1 (not Gen 6)');
  console.log('• Ampharos-Mega: Now Gen 2 (not Gen 6)');
  console.log('• Sceptile-Mega: Now Gen 3 (not Gen 6)');
  console.log('• Garchomp-Mega: Now Gen 4 (not Gen 6)');
}

fixMegaGenerations().catch(console.error);
