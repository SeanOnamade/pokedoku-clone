import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testEvolutionUpdate() {
  console.log('🧪 Testing evolution data update permissions...\n');
  
  try {
    // Try to update a single Pokemon to test permissions
    const { data: updateResult, error: updateError } = await supabase
      .from('pokemon')
      .update({
        evolution_chain_id: 999,
        evolution_trigger: 'test'
      })
      .eq('name', 'bulbasaur')
      .select();

    if (updateError) {
      console.error('❌ Update failed:', updateError.message);
      console.error('Full error:', updateError);
      
      // Check if it's a permissions issue
      if (updateError.message.includes('permission') || updateError.message.includes('policy')) {
        console.log('\n💡 This appears to be a Row Level Security (RLS) permissions issue.');
        console.log('The anonymous key likely cannot UPDATE the pokemon table.');
        console.log('We may need to use a service role key for this migration.');
      }
    } else {
      console.log('✅ Update successful:', updateResult);
      
      // Clean up the test
      await supabase
        .from('pokemon')
        .update({
          evolution_chain_id: null,
          evolution_trigger: null
        })
        .eq('name', 'bulbasaur');
        
      console.log('🧹 Cleaned up test data');
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

testEvolutionUpdate();
