import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkProfilesTable() {
  try {
    console.log('🔍 Checking profiles table...\n');

    // Check if profiles table exists and get structure
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .limit(1);

    if (profileError) {
      console.error('❌ Profiles table error:', profileError.message);
      console.log('💡 This might be why Community page shows "No puzzles found"');
      console.log('🛠️  The query is trying to join with profiles table for creator info');
      return false;
    }

    console.log('✅ Profiles table exists');

    // Try the same query the Community page uses
    const { data: puzzles, error } = await supabase
      .from('shared_puzzles')
      .select(`
        *,
        creator:profiles!creator_id(id, full_name, avatar_url)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Community query error:', error.message);
      console.log('💡 This is the exact error the Community page is encountering');
      return false;
    }

    console.log(`✅ Community query successful! Found ${puzzles?.length || 0} puzzles`);
    
    if (puzzles && puzzles.length > 0) {
      puzzles.forEach((puzzle, index) => {
        console.log(`${index + 1}. "${puzzle.title}" (${puzzle.share_code})`);
        console.log(`   Creator: ${puzzle.creator?.full_name || 'No profile data'}`);
      });
    }

    return true;

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
    return false;
  }
}

checkProfilesTable();

