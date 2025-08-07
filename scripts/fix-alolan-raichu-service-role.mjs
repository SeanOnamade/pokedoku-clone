#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
// Use SERVICE_ROLE_KEY instead of ANON_KEY to bypass RLS
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase configuration. Need SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  console.log('💡 The SERVICE_ROLE_KEY bypasses RLS policies and allows updates');
  console.log('   You can find it in Supabase Dashboard → Settings → API → service_role key');
  process.exit(1);
}

// Create client with service role key (bypasses RLS)
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixAlolanRaichuWithServiceRole() {
  console.log('🔧 Using service role key to bypass RLS and fix Alolan Raichu...');
  
  // First, check current state
  const { data: current, error: readError } = await supabase
    .from('pokemon')
    .select('id, name, generation, region, types')
    .eq('name', 'raichu-alola')
    .single();
    
  if (readError) {
    console.error('❌ Cannot read current data:', readError.message);
    return;
  }
  
  console.log(`Current: ${current.name} - Gen ${current.generation}, ${current.region}`);
  
  // Update with service role (should bypass RLS)
  const { data: updateData, error: updateError } = await supabase
    .from('pokemon')
    .update({ 
      generation: 7,
      region: 'alola' 
    })
    .eq('name', 'raichu-alola')
    .select();
    
  if (updateError) {
    console.error('❌ Update failed even with service role:', updateError.message);
  } else {
    console.log(`✅ Update successful! Rows affected: ${updateData.length}`);
    if (updateData.length > 0) {
      console.log(`   Updated: ${updateData[0].name} - Gen ${updateData[0].generation}, ${updateData[0].region}`);
    }
  }
  
  // Verify the change
  const { data: verification } = await supabase
    .from('pokemon')
    .select('name, generation, region')
    .eq('name', 'raichu-alola')
    .single();
    
  if (verification && verification.generation === 7) {
    console.log('🎉 SUCCESS: Alolan Raichu now correctly shows as Gen 7!');
  } else {
    console.log(`❌ Still showing as Gen ${verification?.generation || 'unknown'}`);
  }
}

fixAlolanRaichuWithServiceRole().catch(console.error);
