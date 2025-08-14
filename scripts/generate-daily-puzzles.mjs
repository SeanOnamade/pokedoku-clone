#!/usr/bin/env node

/**
 * Daily Puzzle Generator Script
 * 
 * This script generates daily puzzles for all grid sizes.
 * It can be run manually or scheduled via cron/GitHub Actions.
 * 
 * By default, it generates puzzles for TOMORROW to ensure they're always ready.
 * 
 * Usage:
 *   node scripts/generate-daily-puzzles.mjs [date]
 *   
 * Examples:
 *   node scripts/generate-daily-puzzles.mjs              # Generate for tomorrow
 *   node scripts/generate-daily-puzzles.mjs 2024-01-15  # Generate for specific date
 */

import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

config({ path: join(projectRoot, '.env.local') });

// Import after loading env vars
import { 
  generateAllDailyPuzzles,
  checkDailyPuzzlesExist
} from '../src/lib/dailyPuzzles.ts';

/**
 * Format date as YYYY-MM-DD
 */
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

/**
 * Parse command line arguments
 */
function parseArgs() {
  const args = process.argv.slice(2);
  
  // Check for help flag
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Daily Puzzle Generator

Usage:
  node scripts/generate-daily-puzzles.mjs [date] [options]

Arguments:
  date        Target date in YYYY-MM-DD format (default: tomorrow)

Options:
  --force     Force regeneration even if puzzles already exist
  --help, -h  Show this help message

Examples:
  node scripts/generate-daily-puzzles.mjs              # Generate for tomorrow
  node scripts/generate-daily-puzzles.mjs 2024-01-15  # Generate for specific date
  node scripts/generate-daily-puzzles.mjs --force     # Force regenerate tomorrow's puzzles
`);
    process.exit(0);
  }

  const force = args.includes('--force');
  const dateArg = args.find(arg => !arg.startsWith('--'));
  
  let targetDate;
  if (dateArg) {
    targetDate = new Date(dateArg);
    if (isNaN(targetDate.getTime())) {
      console.error(`❌ Invalid date format: ${dateArg}`);
      console.error('Please use YYYY-MM-DD format (e.g., 2024-01-15)');
      process.exit(1);
    }
  } else {
    // Generate for TOMORROW by default to ensure puzzles are always ready
    targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 1);
  }

  return {
    date: formatDate(targetDate),
    force
  };
}

/**
 * Main function
 */
async function main() {
  const { date, force } = parseArgs();
  
  console.log('🎯 Daily Puzzle Generator');
  console.log('========================');
  console.log(`📅 Target date: ${date}`);
  console.log(`🔧 Force mode: ${force ? 'ON' : 'OFF'}`);
  console.log('');

  try {
    // Check if puzzles already exist
    if (!force) {
      console.log('🔍 Checking existing puzzles...');
      const existing = await checkDailyPuzzlesExist(date);
      
      const existingCount = Object.values(existing).filter(Boolean).length;
      const existingGrids = Object.entries(existing)
        .filter(([_, exists]) => exists)
        .map(([size, _]) => size);

      if (existingCount > 0) {
        console.log(`⚠️  Found ${existingCount} existing puzzle(s): ${existingGrids.join(', ')}`);
        
        if (existingCount === 3) {
          console.log('✅ All daily puzzles already exist for this date.');
          console.log('💡 Use --force flag to regenerate anyway.');
          process.exit(0);
        } else {
          console.log('🔄 Missing puzzles will be generated...');
        }
      } else {
        console.log('✅ No existing puzzles found. Proceeding with generation...');
      }
      console.log('');
    }

    // Generate puzzles
    console.log('🚀 Starting puzzle generation...');
    const startTime = Date.now();
    
    const result = await generateAllDailyPuzzles(date);
    
    const totalTime = Date.now() - startTime;
    
    // Report results
    console.log('');
    console.log('📊 Generation Results');
    console.log('====================');
    console.log(`⏱️  Total time: ${totalTime}ms`);
    console.log(`✅ Success: ${result.success ? 'YES' : 'NO'}`);
    
    const successCount = result.puzzles.filter(p => p !== null).length;
    console.log(`🎯 Generated: ${successCount}/3 puzzles`);
    
    // Show individual results
    const gridSizes = ['2x2', '3x3', '4x4'];
    result.puzzles.forEach((puzzle, index) => {
      const gridSize = gridSizes[index];
      if (puzzle) {
        console.log(`   ${gridSize}: ✅ ID ${puzzle.id} (${puzzle.difficulty_score.toFixed(2)} difficulty)`);
      } else {
        console.log(`   ${gridSize}: ❌ Failed`);
      }
    });
    
    // Show errors if any
    if (result.errors.length > 0) {
      console.log('');
      console.log('❌ Errors:');
      result.errors.forEach(error => {
        console.log(`   • ${error}`);
      });
    }
    
    console.log('');
    
    if (result.success) {
      console.log('🎉 Daily puzzle generation completed successfully!');
      process.exit(0);
    } else {
      console.log('⚠️  Daily puzzle generation completed with some failures.');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('');
    console.error('💥 Fatal error during puzzle generation:');
    console.error(error);
    console.error('');
    console.error('Please check your environment variables and database connection.');
    process.exit(1);
  }
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (error) => {
  console.error('💥 Unhandled rejection:', error);
  process.exit(1);
});

// Run the script
main();
