import { createClient } from '@supabase/supabase-js';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testEvolutionFix() {
  console.log('🧪 Testing evolution fix with Pikachu...\n');
  
  try {
    // Test the fixed update logic
    const { data: updateData, error: updateError } = await supabase
      .from('pokemon')
      .update({
        evolution_chain_id: 10,
        evolution_trigger: 'base'
      })
      .eq('name', 'pikachu')
      .select('name');

    if (updateError) {
      console.error('❌ Update failed:', updateError.message);
    } else if (!updateData || updateData.length === 0) {
      console.error('❌ No Pokemon found with name: pikachu');
    } else {
      console.log('✅ Update successful:', updateData);
      
      // Verify the update
      const { data: pikachu } = await supabase
        .from('pokemon')
        .select('name, evolution_chain_id, evolution_trigger')
        .eq('name', 'pikachu')
        .single();
        
      console.log('✅ Verified data:', pikachu);
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

testEvolutionFix();
