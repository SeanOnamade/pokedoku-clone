import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables!');
  console.log('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'Set' : 'Missing');
  console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY:', supabaseKey ? 'Set' : 'Missing');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSearch() {
  console.log('🔍 Testing Supabase search function...');
  
  try {
    // Test 1: Check if table exists and has data
    const { data: countData, error: countError } = await supabase
      .from('pokemon')
      .select('*', { count: 'exact', head: true });
    
    if (countError) {
      console.error('❌ Error checking Pokemon count:', countError);
      return;
    }
    
    console.log(`✅ Pokemon table has ${countData} rows`);
    
    // Test 2: Try direct table search (simpler)
    const { data: directData, error: directError } = await supabase
      .from('pokemon')
      .select('pokedex_number, name, types, generation, region, is_legendary, is_mythical, sprite_url')
      .ilike('name', '%pikachu%')
      .limit(5);
    
    if (directError) {
      console.error('❌ Direct search error:', directError);
    } else {
      console.log('✅ Direct search results:', directData?.length || 0, 'Pokemon found');
      if (directData?.length > 0) {
        console.log('📝 Sample result:', directData[0]);
      }
    }
    
    // Test 3: Try RPC function
    const { data: rpcData, error: rpcError } = await supabase
      .rpc('search_pokemon', { search_term: 'pikachu', limit_count: 5 });
    
    if (rpcError) {
      console.error('❌ RPC search error:', rpcError);
      console.log('🔧 The search_pokemon function needs to be created in Supabase');
    } else {
      console.log('✅ RPC search results:', rpcData?.length || 0, 'Pokemon found');
      if (rpcData?.length > 0) {
        console.log('📝 Sample RPC result:', rpcData[0]);
      }
    }
    
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

testSearch();
