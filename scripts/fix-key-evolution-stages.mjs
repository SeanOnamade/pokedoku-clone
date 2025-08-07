#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

// Manual mappings for key Pokemon evolution stages
// This avoids having to call the API for every single Pokemon
const KEY_EVOLUTION_FIXES = [
  // Starter Pokemon Lines - Gen 1
  { name: 'charmander', stage: 'basic' },
  { name: 'charmeleon', stage: 'first' },
  { name: 'charizard', stage: 'final' },
  { name: 'squirtle', stage: 'basic' },
  { name: 'wartortle', stage: 'first' },
  { name: 'blastoise', stage: 'final' },
  { name: 'bulbasaur', stage: 'basic' },
  { name: 'ivysaur', stage: 'first' },
  { name: 'venusaur', stage: 'final' },
  
  // Starter Pokemon Lines - Gen 5 (Samurott line)
  { name: 'oshawott', stage: 'basic' },
  { name: 'dewott', stage: 'first' },
  { name: 'samurott', stage: 'final' },
  { name: 'samurott-hisui', stage: 'final' }, // Regional form of final stage
  
  // Other important evolution lines
  { name: 'pichu', stage: 'basic' },
  { name: 'pikachu', stage: 'first' },
  { name: 'raichu', stage: 'final' },
  { name: 'raichu-alola', stage: 'final' }, // Regional form of final stage
  
  { name: 'magikarp', stage: 'basic' },
  { name: 'gyarados', stage: 'final' },
  
  { name: 'abra', stage: 'basic' },
  { name: 'kadabra', stage: 'first' },
  { name: 'alakazam', stage: 'final' },
  
  { name: 'machop', stage: 'basic' },
  { name: 'machoke', stage: 'first' },
  { name: 'machamp', stage: 'final' },
  
  { name: 'geodude', stage: 'basic' },
  { name: 'geodude-alola', stage: 'basic' },
  { name: 'graveler', stage: 'first' },
  { name: 'graveler-alola', stage: 'first' },
  { name: 'golem', stage: 'final' },
  { name: 'golem-alola', stage: 'final' },
  
  // Single-stage Pokemon (no evolution)
  { name: 'snorlax', stage: 'basic' },
  { name: 'lapras', stage: 'basic' },
  { name: 'ditto', stage: 'basic' },
  { name: 'rotom', stage: 'basic' },
  { name: 'rotom-heat', stage: 'basic' },
  { name: 'rotom-wash', stage: 'basic' },
  { name: 'rotom-frost', stage: 'basic' },
  { name: 'rotom-fan', stage: 'basic' },
  { name: 'rotom-mow', stage: 'basic' },
  
  // Two-stage evolution lines
  { name: 'gastly', stage: 'basic' },
  { name: 'haunter', stage: 'first' },
  { name: 'gengar', stage: 'final' },
  
  { name: 'rhyhorn', stage: 'basic' },
  { name: 'rhydon', stage: 'first' },
  { name: 'rhyperior', stage: 'final' },
  
  // Special cases - legendaries/mythicals are typically single stage
  { name: 'mew', stage: 'basic' },
  { name: 'mewtwo', stage: 'basic' },
  { name: 'celebi', stage: 'basic' },
  { name: 'kyogre', stage: 'basic' },
  { name: 'groudon', stage: 'basic' },
  { name: 'rayquaza', stage: 'basic' },
  
  // Toxtricity line (2-stage)
  { name: 'toxel', stage: 'basic' },
  { name: 'toxtricity-amped', stage: 'final' },
  { name: 'toxtricity-low-key', stage: 'final' },
  
  // Urshifu line 
  { name: 'kubfu', stage: 'basic' },
  { name: 'urshifu-single-strike', stage: 'final' },
  { name: 'urshifu-rapid-strike', stage: 'final' }
];

async function fixKeyEvolutionStages() {
  console.log('🔧 Starting key evolution stage fixes...');
  console.log(`📋 Pokemon to fix: ${KEY_EVOLUTION_FIXES.length}`);
  
  let successCount = 0;
  let errorCount = 0;
  let notFoundCount = 0;
  
  for (const fix of KEY_EVOLUTION_FIXES) {
    try {
      const { data, error } = await supabase
        .from('pokemon')
        .update({ evolution_stage: fix.stage })
        .eq('name', fix.name)
        .select('name, evolution_stage');
        
      if (error) {
        console.error(`❌ Failed to update ${fix.name}:`, error.message);
        errorCount++;
      } else if (data && data.length > 0) {
        console.log(`✅ Updated ${fix.name}: → ${data[0].evolution_stage}`);
        successCount++;
      } else {
        console.log(`⚠️  ${fix.name} not found in database`);
        notFoundCount++;
      }
      
    } catch (error) {
      console.error(`❌ Error updating ${fix.name}:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n🎉 Key evolution stage fix complete!');
  console.log(`✅ Successfully updated: ${successCount} Pokemon`);
  console.log(`⚠️  Not found: ${notFoundCount} Pokemon`);
  console.log(`❌ Errors: ${errorCount} Pokemon`);
  
  // Show what "Final" means now
  console.log('\n📚 "Final" stage explanation:');
  console.log('- "Final" means this Pokemon cannot evolve further');
  console.log('- Examples: Charizard, Blastoise, Venusaur, Samurott, Alakazam');
  console.log('- Regional forms of final evolutions are also "final" (e.g., Alolan Raichu)');
  console.log('- Single-stage Pokemon (like Snorlax, legendaries) remain "basic"');
}

fixKeyEvolutionStages().catch(console.error);
