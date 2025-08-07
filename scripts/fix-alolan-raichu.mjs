#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixAlolanRaichu() {
  console.log('🔧 Fixing Alolan Raichu generation...');
  
  // First, check current state
  const { data: before } = await supabase
    .from('pokemon')
    .select('name, generation, region')
    .eq('name', 'raichu-alola')
    .single();
    
  if (before) {
    console.log(`Current: ${before.name} - Gen ${before.generation}, ${before.region}`);
  }
  
  // Update Alolan Raichu to be Gen 7
  const { data, error } = await supabase
    .from('pokemon')
    .update({ 
      generation: 7,
      region: 'alola' 
    })
    .eq('name', 'raichu-alola')
    .select('name, generation, region');
    
  if (error) {
    console.error('❌ Failed to update Alolan Raichu:', error.message);
    return;
  }
  
  if (data && data.length > 0) {
    console.log(`✅ Updated: ${data[0].name} - Gen ${data[0].generation}, ${data[0].region}`);
    console.log('🎉 Alolan Raichu now correctly shows as Gen 7!');
  } else {
    console.log('⚠️ No rows updated');
  }
}

fixAlolanRaichu().catch(console.error);
