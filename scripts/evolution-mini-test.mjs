import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testEvolutionMiniMigration() {
  console.log('🧪 Testing evolution migration with just Pikachu line...\n');
  
  try {
    // Manually set evolution data for the Pikachu evolution line
    const pikachuEvolution = [
      { name: 'pichu', chain_id: 10, trigger: 'base' },
      { name: 'pikachu', chain_id: 10, trigger: 'level-up' },
      { name: 'raichu', chain_id: 10, trigger: 'use-item' }
    ];
    
    for (const pokemon of pikachuEvolution) {
      console.log(`🔄 Updating ${pokemon.name}...`);
      
      const { data: updateData, error: updateError } = await supabase
        .from('pokemon')
        .update({
          evolution_chain_id: pokemon.chain_id,
          evolution_trigger: pokemon.trigger
        })
        .eq('name', pokemon.name)
        .select('name, evolution_chain_id, evolution_trigger');

      if (updateError) {
        console.error(`❌ Error updating ${pokemon.name}:`, updateError.message);
      } else if (!updateData || updateData.length === 0) {
        console.error(`❌ No Pokemon found with name: ${pokemon.name}`);
      } else {
        console.log(`✅ Updated ${pokemon.name}:`, updateData[0]);
      }
    }
    
    // Test the Evolution Tree component
    console.log('\n🧬 Testing evolution chain lookup...');
    const { data: chainPokemon } = await supabase
      .from('pokemon')
      .select('name, evolution_chain_id, evolution_trigger')
      .eq('evolution_chain_id', 10);
      
    console.log('Evolution chain #10:', chainPokemon);
    
  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

testEvolutionMiniMigration();
