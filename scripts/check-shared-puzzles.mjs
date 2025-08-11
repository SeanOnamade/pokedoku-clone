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

async function checkSharedPuzzles() {
  try {
    console.log('🔍 Checking shared puzzles in database...\n');

    // Check if the table exists
    const { data: tables, error: tableError } = await supabase
      .from('shared_puzzles')
      .select('*')
      .limit(1);

    if (tableError) {
      console.error('❌ Error accessing shared_puzzles table:', tableError.message);
      console.log('💡 Make sure you ran the shared-puzzles-schema.sql script in Supabase SQL editor');
      return;
    }

    // Get all shared puzzles
    const { data: puzzles, error } = await supabase
      .from('shared_puzzles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Error fetching shared puzzles:', error.message);
      return;
    }

    if (!puzzles || puzzles.length === 0) {
      console.log('📭 No shared puzzles found in database');
      console.log('💡 This is normal if no one has shared a puzzle yet');
      console.log('');
      console.log('🎯 To create a shared puzzle:');
      console.log('1. Complete a random puzzle (not daily)');
      console.log('2. Click "Share" in the completion modal');
      console.log('3. Add a title and click "Create Share Code"');
      return;
    }

    console.log(`✅ Found ${puzzles.length} shared puzzle(s):\n`);

    puzzles.forEach((puzzle, index) => {
      console.log(`${index + 1}. "${puzzle.title}"`);
      console.log(`   Code: ${puzzle.share_code}`);
      console.log(`   Creator: ${puzzle.creator_id || 'Unknown'}`);
      console.log(`   Grid: ${puzzle.grid_size}`);
      console.log(`   Plays: ${puzzle.play_count}`);
      console.log(`   Created: ${new Date(puzzle.created_at).toLocaleString()}`);
      if (puzzle.description) {
        console.log(`   Description: ${puzzle.description}`);
      }
      console.log('');
    });

    // Check specific code if provided
    const searchCode = process.argv[2];
    if (searchCode) {
      console.log(`🔍 Searching for code: ${searchCode.toUpperCase()}\n`);
      
      const { data: specificPuzzle, error: searchError } = await supabase
        .from('shared_puzzles')
        .select('*')
        .eq('share_code', searchCode.toUpperCase())
        .single();

      if (searchError || !specificPuzzle) {
        console.log(`❌ Puzzle with code "${searchCode.toUpperCase()}" not found`);
      } else {
        console.log(`✅ Found puzzle: "${specificPuzzle.title}"`);
        console.log(`   Code: ${specificPuzzle.share_code}`);
        console.log(`   Created: ${new Date(specificPuzzle.created_at).toLocaleString()}`);
      }
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
}

checkSharedPuzzles();

