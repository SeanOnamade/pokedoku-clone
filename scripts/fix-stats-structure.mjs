import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixStatsStructure() {
  console.log('🔧 FIXING STATS STRUCTURE');
  console.log('=========================\n');
  
  // Get all Pokemon with base_stats that might have dashes instead of underscores
  const { data: allPokemon, error } = await supabase
    .from('pokemon')
    .select('id, name, pokedex_number, base_stats')
    .not('base_stats', 'is', null);
    
  if (error) {
    console.error('❌ Error fetching Pokemon:', error);
    return;
  }
  
  console.log(`📊 Found ${allPokemon.length} Pokemon with base_stats`);
  
  let fixedCount = 0;
  let alreadyCorrectCount = 0;
  
  for (const pokemon of allPokemon) {
    const stats = pokemon.base_stats;
    
    // Check if stats have dashes (incorrect) or underscores (correct)
    const hasDashes = stats.hasOwnProperty('special-attack') || stats.hasOwnProperty('special-defense');
    const hasUnderscores = stats.hasOwnProperty('special_attack') || stats.hasOwnProperty('special_defense');
    
    if (hasDashes && !hasUnderscores) {
      console.log(`🔧 Fixing ${pokemon.name} (#${pokemon.pokedex_number})...`);
      
      // Convert dashes to underscores
      const fixedStats = {
        hp: stats.hp,
        attack: stats.attack,
        defense: stats.defense,
        special_attack: stats['special-attack'],
        special_defense: stats['special-defense'],
        speed: stats.speed
      };
      
      const bst = fixedStats.hp + fixedStats.attack + fixedStats.defense + 
                  fixedStats.special_attack + fixedStats.special_defense + fixedStats.speed;
      
      console.log(`   Old structure: ${JSON.stringify(stats)}`);
      console.log(`   New structure: ${JSON.stringify(fixedStats)}`);
      console.log(`   BST: ${bst}`);
      
      // Update the Pokemon
      const { error: updateError } = await supabase
        .from('pokemon')
        .update({ base_stats: fixedStats })
        .eq('id', pokemon.id);
        
      if (updateError) {
        console.error(`   ❌ Error updating ${pokemon.name}:`, updateError);
      } else {
        console.log(`   ✅ Fixed ${pokemon.name}`);
        fixedCount++;
      }
    } else if (hasUnderscores) {
      alreadyCorrectCount++;
    } else {
      console.log(`⚠️  ${pokemon.name} has unexpected stats structure:`, stats);
    }
  }
  
  console.log(`\n📊 SUMMARY:`);
  console.log(`   ✅ Fixed: ${fixedCount} Pokemon`);
  console.log(`   ✅ Already correct: ${alreadyCorrectCount} Pokemon`);
  console.log(`   📊 Total processed: ${allPokemon.length} Pokemon`);
  
  if (fixedCount > 0) {
    console.log('\n🎉 Stats structure fix complete!');
    
    // Test a few recently added Pokemon to verify the fix
    console.log('\n🔍 Verifying fixes on recently added Pokemon:');
    const testPokemon = ['kyogre-primal', 'groudon-primal', 'morpeko-hangry', 'zacian-crowned', 'ogerpon-wellspring-mask'];
    
    for (const name of testPokemon) {
      const { data: pokemon, error } = await supabase
        .from('pokemon')
        .select('name, pokedex_number, base_stats')
        .eq('name', name)
        .single();
        
      if (!error && pokemon) {
        const stats = pokemon.base_stats;
        const bst = stats.hp + stats.attack + stats.defense + 
                    stats.special_attack + stats.special_defense + stats.speed;
        console.log(`   ✅ ${pokemon.name}: BST ${bst} (structure: ${stats.special_attack ? 'correct' : 'WRONG'})`);
      }
    }
  } else {
    console.log('\n✅ No fixes needed - all Pokemon have correct stats structure!');
  }
}

fixStatsStructure().catch(console.error);
