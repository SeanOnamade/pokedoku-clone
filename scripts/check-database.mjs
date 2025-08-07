#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDatabase() {
  console.log('🔍 Checking what Raichu forms exist in database...');
  
  // Look for any Raichu-related Pokemon
  const { data: raichu, error } = await supabase
    .from('pokemon')
    .select('name, display_name, generation, region, types')
    .ilike('name', '%raichu%');
    
  if (error) {
    console.error('Error:', error);
    return;
  }
  
  console.log('Raichu forms found:');
  raichu.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Gen ${p.generation}, ${p.region}, Types: ${p.types.join(', ')}`);
  });
  
  console.log('\n🔍 Checking Rotom forms...');
  const { data: rotom } = await supabase
    .from('pokemon')
    .select('name, display_name, generation, region, types')
    .ilike('name', '%rotom%');
    
  console.log('Rotom forms found:');
  rotom.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Gen ${p.generation}, ${p.region}, Types: ${p.types.join(', ')}`);
  });
  
  console.log('\n🔍 Checking Urshifu forms...');
  const { data: urshifu } = await supabase
    .from('pokemon')
    .select('name, display_name, generation, region, types')
    .ilike('name', '%urshifu%');
    
  console.log('Urshifu forms found:');
  urshifu.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Gen ${p.generation}, ${p.region}, Types: ${p.types.join(', ')}`);
  });
  
  console.log('\n🔍 Checking Toxtricity forms...');
  const { data: toxtricity } = await supabase
    .from('pokemon')
    .select('name, display_name, generation, region, types')
    .ilike('name', '%toxtricity%');
    
  console.log('Toxtricity forms found:');
  toxtricity.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Gen ${p.generation}, ${p.region}, Types: ${p.types.join(', ')}`);
  });
}

checkDatabase().catch(console.error);
