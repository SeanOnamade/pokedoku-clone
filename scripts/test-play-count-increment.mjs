#!/usr/bin/env node

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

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

async function testPlayCountIncrement() {
  try {
    console.log('🧪 Testing play count increment function...');
    
    // First, let's see if we have any shared puzzles to test with
    const { data: puzzles, error: fetchError } = await supabase
      .from('shared_puzzles')
      .select('share_code, play_count, title')
      .limit(1);
    
    if (fetchError) {
      console.error('❌ Error fetching shared puzzles:', fetchError);
      return;
    }
    
    if (!puzzles || puzzles.length === 0) {
      console.log('📝 No shared puzzles found. Creating a test puzzle...');
      
      // Create a test puzzle
      const { data: newPuzzle, error: createError } = await supabase
        .from('shared_puzzles')
        .insert({
          share_code: 'TEST1234',
          title: 'Test Puzzle for Play Count',
          description: 'This is a test puzzle to verify play count increment',
          grid_size: '2x2',
          constraints: {
            rows: ['Fire', 'Water'],
            columns: ['Kanto', 'Johto']
          },
          difficulty_score: 0.5,
          play_count: 0
        })
        .select()
        .single();
      
      if (createError) {
        console.error('❌ Error creating test puzzle:', createError);
        return;
      }
      
      console.log('✅ Created test puzzle:', newPuzzle.share_code);
      puzzles[0] = newPuzzle;
    }
    
    const testPuzzle = puzzles[0];
    console.log(`📊 Before test - Puzzle "${testPuzzle.title}" (${testPuzzle.share_code}): play_count = ${testPuzzle.play_count}`);
    
    // Test the increment function
    console.log('🔄 Calling increment function...');
    const { data, error } = await supabase.rpc('increment_shared_puzzle_play_count', {
      share_code_param: testPuzzle.share_code
    });
    
    if (error) {
      console.error('❌ Error calling increment function:', error);
      return;
    }
    
    console.log('✅ Function called successfully');
    
    // Check the result
    const { data: updatedPuzzle, error: checkError } = await supabase
      .from('shared_puzzles')
      .select('play_count, updated_at')
      .eq('share_code', testPuzzle.share_code)
      .single();
    
    if (checkError) {
      console.error('❌ Error checking updated puzzle:', checkError);
      return;
    }
    
    console.log(`📊 After test - play_count = ${updatedPuzzle.play_count}`);
    console.log(`🕒 Updated at: ${updatedPuzzle.updated_at}`);
    
    if (updatedPuzzle.play_count === testPuzzle.play_count + 1) {
      console.log('🎉 SUCCESS! Play count incremented correctly');
    } else {
      console.log('❌ FAILED! Play count did not increment as expected');
    }
    
    // Test with invalid share code
    console.log('\n🧪 Testing with invalid share code...');
    const { data: invalidData, error: invalidError } = await supabase.rpc('increment_shared_puzzle_play_count', {
      share_code_param: 'INVALID123'
    });
    
    if (invalidError) {
      console.error('❌ Error with invalid code (expected):', invalidError);
    } else {
      console.log('✅ Invalid code handled gracefully (no error thrown)');
    }
    
  } catch (error) {
    console.error('💥 Unexpected error:', error);
  }
}

testPlayCountIncrement();
