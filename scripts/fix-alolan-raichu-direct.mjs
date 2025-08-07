#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixAlolanRaichuDirect() {
  console.log('🔧 Attempting to fix Alolan Raichu generation issue...');
  
  // First, check if we can read the current data
  console.log('1. Current state check:');
  const { data: current, error: readError } = await supabase
    .from('pokemon')
    .select('id, name, generation, region, types')
    .eq('name', 'raichu-alola')
    .single();
    
  if (readError) {
    console.error('❌ Cannot read current data:', readError.message);
    return;
  }
  
  if (current) {
    console.log(`   Current: ${current.name} - Gen ${current.generation}, ${current.region}, Types: ${current.types.join('/')}`);
    console.log(`   Database ID: ${current.id}`);
  }
  
  // Try updating with different approaches
  console.log('\n2. Attempting update via name match:');
  const { data: updateData, error: updateError } = await supabase
    .from('pokemon')
    .update({ 
      generation: 7,
      region: 'alola' 
    })
    .eq('name', 'raichu-alola')
    .select();
    
  if (updateError) {
    console.error('❌ Update failed:', updateError.message);
    console.log('   This might be due to RLS (Row Level Security) policies');
    
    // Try via RPC if available
    console.log('\n3. Checking available RPC functions:');
    const { data: rpcFunctions, error: rpcError } = await supabase.rpc('pg_get_functiondef', {});
    
    if (!rpcError && rpcFunctions) {
      console.log('   Available RPC functions found, trying alternative approach...');
    } else {
      console.log('   No RPC functions available');
    }
  } else {
    console.log(`✅ Update successful! Rows affected: ${updateData.length}`);
    if (updateData.length > 0) {
      console.log(`   Updated: ${updateData[0].name} - Gen ${updateData[0].generation}, ${updateData[0].region}`);
    }
  }
  
  // Verify the change
  console.log('\n4. Verification:');
  const { data: verification } = await supabase
    .from('pokemon')
    .select('name, generation, region')
    .eq('name', 'raichu-alola')
    .single();
    
  if (verification) {
    if (verification.generation === 7) {
      console.log('🎉 SUCCESS: Alolan Raichu now shows as Gen 7!');
    } else {
      console.log(`❌ Still showing as Gen ${verification.generation}`);
      console.log('   The database may have restrictions preventing updates');
      console.log('   You may need to fix this manually in your Supabase dashboard');
    }
  }
}

fixAlolanRaichuDirect().catch(console.error);
