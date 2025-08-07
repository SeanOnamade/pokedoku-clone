#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

// Clear, intuitive evolution stage mappings
// "first" = 1st stage (base form that can evolve)
// "second" = 2nd stage (evolved once)  
// "third" = 3rd stage (evolved twice, final form)
// No evolution stage constraint for single-stage Pokemon - just omit this field
const CLEAR_EVOLUTION_STAGES = [
  // Starter Pokemon Lines - Gen 1
  { name: 'charmander', stage: 'first' },    // 1st stage
  { name: 'charmeleon', stage: 'second' },   // 2nd stage
  { name: 'charizard', stage: 'third' },     // 3rd stage (final)
  { name: 'squirtle', stage: 'first' },
  { name: 'wartortle', stage: 'second' },
  { name: 'blastoise', stage: 'third' },
  { name: 'bulbasaur', stage: 'first' },
  { name: 'ivysaur', stage: 'second' },
  { name: 'venusaur', stage: 'third' },
  
  // Starter Pokemon Lines - Gen 5 (Samurott line)
  { name: 'oshawott', stage: 'first' },      // 1st stage
  { name: 'dewott', stage: 'second' },       // 2nd stage
  { name: 'samurott', stage: 'third' },      // 3rd stage
  { name: 'samurott-hisui', stage: 'third' }, // Regional form of 3rd stage
  
  // Pikachu line (3-stage with baby)
  { name: 'pichu', stage: 'first' },         // 1st stage (baby)
  { name: 'pikachu', stage: 'second' },      // 2nd stage 
  { name: 'raichu', stage: 'third' },        // 3rd stage
  { name: 'raichu-alola', stage: 'third' },  // Regional form of 3rd stage
  
  // Two-stage evolution lines
  { name: 'magikarp', stage: 'first' },      // 1st stage
  { name: 'gyarados', stage: 'second' },     // 2nd stage (final)
  
  { name: 'gastly', stage: 'first' },
  { name: 'haunter', stage: 'second' },
  { name: 'gengar', stage: 'third' },
  
  { name: 'abra', stage: 'first' },
  { name: 'kadabra', stage: 'second' },
  { name: 'alakazam', stage: 'third' },
  
  { name: 'machop', stage: 'first' },
  { name: 'machoke', stage: 'second' },
  { name: 'machamp', stage: 'third' },
  
  { name: 'geodude', stage: 'first' },
  { name: 'geodude-alola', stage: 'first' },
  { name: 'graveler', stage: 'second' },
  { name: 'graveler-alola', stage: 'second' },
  { name: 'golem', stage: 'third' },
  { name: 'golem-alola', stage: 'third' },
  
  { name: 'rhyhorn', stage: 'first' },
  { name: 'rhydon', stage: 'second' },
  { name: 'rhyperior', stage: 'third' },
  
  // Toxtricity line (2-stage)
  { name: 'toxel', stage: 'first' },
  { name: 'toxtricity-amped', stage: 'second' },
  { name: 'toxtricity-low-key', stage: 'second' },
  
  // Urshifu line (2-stage)
  { name: 'kubfu', stage: 'first' },
  { name: 'urshifu-single-strike', stage: 'second' },
  { name: 'urshifu-rapid-strike', stage: 'second' },
  
  // Single-stage Pokemon - we'll just remove their evolution_stage entirely
  // (No constraint needed - they simply don't participate in evolution stage puzzles)
];

async function fixEvolutionStagesClear() {
  console.log('🔧 Implementing clear evolution stage system...');
  console.log('📚 New system:');
  console.log('   - "first" = 1st stage (e.g., Oshawott, Charmander)');
  console.log('   - "second" = 2nd stage (e.g., Dewott, Charmeleon)'); 
  console.log('   - "third" = 3rd stage (e.g., Samurott, Charizard)');
  console.log('   - Single-stage Pokemon have no evolution constraint');
  console.log(`📋 Pokemon to fix: ${CLEAR_EVOLUTION_STAGES.length}\n`);
  
  let successCount = 0;
  let errorCount = 0;
  let notFoundCount = 0;
  
  for (const fix of CLEAR_EVOLUTION_STAGES) {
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
        console.log(`✅ ${fix.name}: → ${fix.stage}`);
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
  
  console.log('\n🎉 Evolution stage system updated!');
  console.log(`✅ Successfully updated: ${successCount} Pokemon`);
  console.log(`⚠️  Not found: ${notFoundCount} Pokemon`);
  console.log(`❌ Errors: ${errorCount} Pokemon`);
  
  console.log('\n📚 Evolution stage meanings:');
  console.log('• "first" = Can evolve (Oshawott, Charmander)');
  console.log('• "second" = Evolved once (Dewott, Charmeleon)'); 
  console.log('• "third" = Evolved twice (Samurott, Charizard)');
  console.log('• Both regular and Hisuian Samurott are "third" stage');
  console.log('• Single-stage Pokemon (legendaries, etc.) have no evolution constraint');
}

fixEvolutionStagesClear().catch(console.error);
