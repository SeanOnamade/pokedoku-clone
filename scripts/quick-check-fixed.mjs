#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

console.log('🔍 Quick check of key regional forms...\n');

const testForms = [
  'exeggutor-alola',  // Should be Gen 7
  'vulpix-alola',     // Should be Gen 7  
  'meowth-galar',     // Should be Gen 8
  'ponyta-galar',     // Should be Gen 8
  'typhlosion-hisui', // Should be Gen 8
  'samurott-hisui',   // Should be Gen 8
  'wooper-paldea'     // Should be Gen 9
];

for (const name of testForms) {
  const { data, error } = await supabase
    .from('pokemon')
    .select('name, generation, types')
    .eq('name', name)
    .single();
    
  if (error) {
    console.log(`❌ ${name}: Error - ${error.message}`);
  } else {
    const types = data.types.join('/');
    console.log(`✅ ${name}: Gen ${data.generation} (${types})`);
  }
}

console.log('\n🎉 If all show correct generations, the fix worked!');
