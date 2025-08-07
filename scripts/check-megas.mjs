#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });
config({ path: '.env.local' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkMegaEvolutions() {
  console.log('🔍 Checking for Mega Evolutions in database...');
  
  // Look for any Pokemon with "mega" in the name
  const { data: megas, error } = await supabase
    .from('pokemon')
    .select('name, display_name, types, generation, region')
    .ilike('name', '%mega%');
    
  if (error) {
    console.error('Error:', error);
    return;
  }
  
  console.log(`Found ${megas.length} Pokemon with "mega" in name:`);
  megas.forEach(p => {
    console.log(`- ${p.name} (${p.display_name}) - Types: ${p.types.join(', ')}, Gen ${p.generation}`);
  });
  
  // Check for some specific Mega evolutions that change types
  console.log('\n🔍 Checking for specific type-changing Megas...');
  
  const typChangingMegas = [
    'charizard-mega-x',    // Fire/Flying → Fire/Dragon
    'charizard-mega-y',    // Fire/Flying → Fire/Flying (same)
    'mewtwo-mega-x',       // Psychic → Psychic/Fighting  
    'mewtwo-mega-y',       // Psychic → Psychic (same)
    'ampharos-mega',       // Electric → Electric/Dragon
    'sceptile-mega',       // Grass → Grass/Dragon
    'altaria-mega',        // Dragon/Flying → Dragon/Fairy
    'lopunny-mega',        // Normal → Normal/Fighting
    'gyarados-mega',       // Water/Flying → Water/Dark
    'pinsir-mega',         // Bug → Bug/Flying
    'aerodactyl-mega'      // Rock/Flying → Rock/Flying (same)
  ];
  
  for (const megaName of typChangingMegas) {
    const { data: mega } = await supabase
      .from('pokemon')
      .select('name, display_name, types')
      .eq('name', megaName)
      .single();
      
    if (mega) {
      console.log(`✅ ${mega.name}: ${mega.types.join('/')}`);
    } else {
      console.log(`❌ ${megaName}: Not found`);
    }
  }
  
  // Check what the regular forms have for comparison
  console.log('\n🔍 Checking regular forms for comparison...');
  const regularForms = ['charizard', 'mewtwo', 'ampharos', 'sceptile', 'altaria'];
  
  for (const pokemonName of regularForms) {
    const { data: regular } = await supabase
      .from('pokemon')
      .select('name, types')
      .eq('name', pokemonName)
      .single();
      
    if (regular) {
      console.log(`🔹 ${regular.name}: ${regular.types.join('/')}`);
    }
  }
  
  if (megas.length === 0) {
    console.log('\n💡 No Mega Evolutions found in database.');
    console.log('   This explains why type-changing Megas aren\'t available in puzzles.');
    console.log('   Consider adding them if you want more type combination variety!');
  } else {
    console.log('\n💡 Mega Evolutions are present but may be incomplete.');
  }
}

checkMegaEvolutions().catch(console.error);
