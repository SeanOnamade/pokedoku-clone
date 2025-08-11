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

async function testFixedQuery() {
  try {
    console.log('🔍 Testing fixed Community page query...\n');

    // Test the fixed query (without profiles join)
    const { data: puzzles, error } = await supabase
      .from('shared_puzzles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Query failed:', error.message);
      return;
    }

    console.log(`✅ Query successful! Found ${puzzles?.length || 0} puzzles`);
    
    if (puzzles && puzzles.length > 0) {
      console.log('\n📋 Puzzles that will show on Community page:\n');
      puzzles.forEach((puzzle, index) => {
        console.log(`${index + 1}. "${puzzle.title}"`);
        console.log(`   Code: ${puzzle.share_code}`);
        console.log(`   Grid: ${puzzle.grid_size}`);
        console.log(`   Plays: ${puzzle.play_count}`);
        console.log(`   Created: ${new Date(puzzle.created_at).toLocaleString()}`);
        if (puzzle.description) {
          console.log(`   Description: ${puzzle.description}`);
        }
        console.log('');
      });
    }

    // Test specific code lookup
    console.log('🔍 Testing code lookup (ZE22RIFL)...\n');
    
    const { data: specificPuzzle, error: codeError } = await supabase
      .from('shared_puzzles')
      .select('*')
      .eq('share_code', 'ZE22RIFL')
      .single();

    if (codeError) {
      console.error('❌ Code lookup failed:', codeError.message);
    } else {
      console.log(`✅ Code lookup successful!`);
      console.log(`   Found: "${specificPuzzle.title}" (${specificPuzzle.share_code})`);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

testFixedQuery();

