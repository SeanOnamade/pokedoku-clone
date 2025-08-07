#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkEvolutionStages() {
  console.log('🔍 Checking evolution stages...');
  
  // Check what evolution stages exist
  const { data: stages } = await supabase
    .from('pokemon')
    .select('evolution_stage')
    .not('evolution_stage', 'is', null);
    
  const uniqueStages = [...new Set(stages.map(s => s.evolution_stage))];
  console.log('Available evolution stages:', uniqueStages);
  
  // Check Samurott forms specifically
  console.log('\n🔍 Checking Samurott forms...');
  const { data: samurott } = await supabase
    .from('pokemon')
    .select('name, display_name, evolution_stage, generation, region')
    .ilike('name', '%samurott%');
    
  console.log('Samurott forms found:');
  samurott.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Stage: ${p.evolution_stage}, Gen ${p.generation}, ${p.region}`);
  });
  
  // Check the Oshawott evolution line
  console.log('\n🔍 Checking Oshawott evolution line...');
  const { data: oshawottLine } = await supabase
    .from('pokemon')
    .select('name, display_name, evolution_stage, generation, region')
    .or('name.eq.oshawott,name.eq.dewott,name.eq.samurott,name.eq.samurott-hisui');
    
  console.log('Oshawott line:');
  oshawottLine.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Stage: ${p.evolution_stage}, Gen ${p.generation}, ${p.region}`);
  });
  
  // Check a few other 3-stage evolution lines
  console.log('\n🔍 Checking other 3-stage lines for "final" stage...');
  const { data: charizardLine } = await supabase
    .from('pokemon')
    .select('name, display_name, evolution_stage')
    .or('name.eq.charmander,name.eq.charmeleon,name.eq.charizard');
    
  console.log('Charizard line:');
  charizardLine.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Stage: ${p.evolution_stage}`);
  });
  
  const { data: blastoiseeLine } = await supabase
    .from('pokemon')
    .select('name, display_name, evolution_stage')
    .or('name.eq.squirtle,name.eq.wartortle,name.eq.blastoise');
    
  console.log('Blastoise line:');
  blastoiseeLine.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Stage: ${p.evolution_stage}`);
  });
}

checkEvolutionStages().catch(console.error);
