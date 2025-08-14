#!/usr/bin/env node

/**
 * Daily Puzzle Generator Script (Standalone)
 * 
 * This script generates daily puzzles for all grid sizes without TypeScript dependencies.
 * It can be run manually or scheduled via cron/GitHub Actions.
 * 
 * By default, it generates puzzles for TOMORROW to ensure they're always ready.
 * 
 * Usage:
 *   node scripts/generate-daily-puzzles-simple.mjs [date]
 */

import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createClient } from '@supabase/supabase-js';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

config({ path: join(projectRoot, '.env.local') });

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:');
  console.error('   NEXT_PUBLIC_SUPABASE_URL');
  console.error('   SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Generate a truly random puzzle using proper constraint logic
 */
async function generateRandomPuzzle(gridSize, difficulty = 'medium') {
  // Convert difficulty string to numeric score
  const difficultyScores = {
    'easy': 0.3,
    'medium': 0.5, 
    'hard': 0.8
  };
  const difficultyScore = difficultyScores[difficulty] || 0.5;
  
  // Get all Pokemon data from Supabase
  const { data: pokemonData, error } = await supabase
    .from('pokemon')
    .select('*');
    
  if (error || !pokemonData) {
    throw new Error(`Failed to fetch Pokemon data: ${error?.message}`);
  }
  
  console.log(`📊 Loaded ${pokemonData.length} Pokemon for puzzle generation`);
  
  // Convert to proper format for constraint engine
  const pokemon = pokemonData.map(p => ({
    id: p.id,
    name: p.name,
    types: p.types || [], // Database already has types array
    generation: p.generation,
    region: p.region,
    evolution_stage: p.evolution_stage,
    is_legendary: p.is_legendary,
    is_mythical: p.is_mythical,
    is_baby: p.is_baby,
    is_starter: p.is_starter,
    is_ultra_beast: p.is_ultra_beast,
    is_fossil: p.is_fossil,
    base_stat_total: p.base_stats ? 
      Object.values(p.base_stats).reduce((sum, stat) => sum + stat, 0) : 0,
    // Add other required fields with defaults
    stats: p.base_stats || { hp: 0, attack: 0, defense: 0, special_attack: 0, special_defense: 0, speed: 0 },
    evolution_chain_id: p.evolution_chain_id || 0,
    hidden_ability: p.abilities?.[1] || null,
    color: 'unknown'
  }));
  
  // Use the same constraint generation logic as the main puzzle generator
  const maxAttempts = 50;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const puzzle = await generateValidPuzzle(gridSize, difficulty, pokemon, attempt);
      if (puzzle) {
        return {
          ...puzzle,
          difficulty: difficultyScore
        };
      }
    } catch (error) {
      console.log(`❌ Attempt ${attempt} failed: ${error.message}`);
    }
  }
  
  throw new Error(`Failed to generate valid puzzle after ${maxAttempts} attempts`);
}

/**
 * Generate a valid puzzle with smart random constraints
 */
async function generateValidPuzzle(gridSize, difficulty, pokemon, attempt) {
  const size = parseInt(gridSize.charAt(0));
  
  // Constraint categories for balanced selection
  const constraintCategories = {
    types: ['Fire', 'Water', 'Electric', 'Grass', 'Psychic', 'Rock', 'Flying', 'Normal',
            'Fighting', 'Poison', 'Ground', 'Bug', 'Ghost', 'Steel', 'Dragon', 'Dark', 'Fairy', 'Ice'],
    
    // Only use a subset of regions/gens to avoid conflicts
    regions: ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos'],
    
    specialEasy: ['Starter', 'Basic', 'Final'],
    specialHard: ['Legendary', 'Mythical', 'Fossil']
  };
  
  // Generate constraints based on difficulty
  let selectedConstraints = [];
  
  if (difficulty === 'easy') {
    // 2x2: Mostly types + some easy special
    const types = shuffleArray([...constraintCategories.types]).slice(0, 3);
    const special = shuffleArray([...constraintCategories.specialEasy]).slice(0, 1);
    selectedConstraints = [...types, ...special];
  } else if (difficulty === 'medium') {
    // 3x3: Mix of types, regions, and easy special
    const types = shuffleArray([...constraintCategories.types]).slice(0, 3);
    const regions = shuffleArray([...constraintCategories.regions]).slice(0, 2);
    const special = shuffleArray([...constraintCategories.specialEasy]).slice(0, 1);
    selectedConstraints = [...types, ...regions, ...special];
  } else {
    // 4x4: More complex mix including hard categories
    const types = shuffleArray([...constraintCategories.types]).slice(0, 4);
    const regions = shuffleArray([...constraintCategories.regions]).slice(0, 2);
    const specialEasy = shuffleArray([...constraintCategories.specialEasy]).slice(0, 1);
    const specialHard = shuffleArray([...constraintCategories.specialHard]).slice(0, 1);
    selectedConstraints = [...types, ...regions, ...specialEasy, ...specialHard];
  }
  
  // Shuffle and assign to rows/columns
  const shuffled = shuffleArray(selectedConstraints);
  const rowConstraints = shuffled.slice(0, size);
  const colConstraints = shuffled.slice(size, size * 2);
  
  // Basic conflict check (simplified)
  if (hasBasicConflicts(rowConstraints, colConstraints)) {
    throw new Error(`Basic conflicts detected`);
  }
  
  // Validate that each cell has valid Pokemon
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const rowConstraint = rowConstraints[row];
      const colConstraint = colConstraints[col];
      
      const validPokemon = pokemon.filter(p => 
        validateConstraint(p, rowConstraint) && validateConstraint(p, colConstraint)
      );
      
      if (validPokemon.length === 0) {
        throw new Error(`No valid Pokemon for ${rowConstraint} + ${colConstraint}`);
      }
    }
  }
  
  console.log(`✅ Generated valid puzzle (attempt ${attempt}): ${rowConstraints.join(', ')} / ${colConstraints.join(', ')}`);
  
  return {
    id: `${gridSize}-${Date.now()}`,
    rowConstraints,
    colConstraints,
    grid: createEmptyGrid(size, rowConstraints, colConstraints),
    difficultyBreakdown: calculateDifficultyBreakdown(rowConstraints, colConstraints)
  };
}

/**
 * Shuffle array helper
 */
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Check for basic conflicts (much simpler)
 */
function hasBasicConflicts(rowConstraints, colConstraints) {
  const allConstraints = [...rowConstraints, ...colConstraints];
  
  // Only check for obvious conflicts
  const evolutionStages = ['Basic', 'First', 'Second', 'Final'];
  const stageConstraints = allConstraints.filter(c => evolutionStages.includes(c));
  if (stageConstraints.length > 1) {
    return true; // Multiple evolution stages
  }
  
  const exclusiveCategories = ['Legendary', 'Mythical'];
  const categoryConstraints = allConstraints.filter(c => exclusiveCategories.includes(c));
  if (categoryConstraints.length > 1) {
    return true; // Multiple exclusive categories  
  }
  
  return false;
}

/**
 * Validate if a Pokemon meets a constraint (simplified)
 */
function validateConstraint(pokemon, constraint) {
  // Type constraints (case-insensitive)
  if (pokemon.types.some(type => type.toLowerCase() === constraint.toLowerCase())) {
    return true;
  }
  
  // Region constraints (case-insensitive)
  if (pokemon.region && pokemon.region.toLowerCase() === constraint.toLowerCase()) {
    return true;
  }
  
  // Generation constraints
  if (constraint.startsWith('Gen ')) {
    const gen = parseInt(constraint.split(' ')[1]);
    return pokemon.generation === gen;
  }
  
  // Evolution stage constraints (case-insensitive)
  if (pokemon.evolution_stage && pokemon.evolution_stage.toLowerCase() === constraint.toLowerCase()) {
    return true;
  }
  
  // Special category constraints
  switch (constraint) {
    case 'Legendary': return pokemon.is_legendary;
    case 'Mythical': return pokemon.is_mythical;
    case 'Baby': return pokemon.is_baby;
    case 'Starter': return pokemon.is_starter;
    case 'Ultra-Beast': return pokemon.is_ultra_beast;
    case 'Fossil': return pokemon.is_fossil;
    case 'Pseudo-Legendary': 
      // Use hardcoded list for accuracy
      const pseudoLegendaries = [
        'dragonite', 'tyranitar', 'salamence', 'metagross', 'garchomp', 
        'hydreigon', 'goodra', 'kommo-o', 'dragapult', 'goodra-hisui', 'baxcalibur'
      ];
      return pseudoLegendaries.includes(pokemon.name.toLowerCase());
  }
  
  return false;
}

/**
 * Create empty grid structure
 */
function createEmptyGrid(size, rowConstraints, colConstraints) {
  const grid = [];
  for (let row = 0; row < size; row++) {
    grid[row] = [];
    for (let col = 0; col < size; col++) {
      grid[row][col] = {
        name: '',
        constraints: [rowConstraints[row], colConstraints[col]],
        isCorrect: false,
        pokemonOptions: []
      };
    }
  }
  return grid;
}

/**
 * Calculate difficulty breakdown
 */
function calculateDifficultyBreakdown(rowConstraints, colConstraints) {
  const easyConstraints = ['Fire', 'Water', 'Electric', 'Grass', 'Normal', 'Kanto', 'Johto'];
  const hardConstraints = ['Legendary', 'Mythical', 'Ultra-Beast', 'Pseudo-Legendary', 'Baby'];
  
  const allConstraints = [...rowConstraints, ...colConstraints];
  const easy = allConstraints.filter(c => easyConstraints.includes(c)).length;
  const hard = allConstraints.filter(c => hardConstraints.includes(c)).length;
  const medium = allConstraints.length - easy - hard;
  
  return { easy, medium, hard };
}

/**
 * Generate a daily puzzle for a specific grid size
 */
async function generateDailyPuzzle(date, gridSize, difficulty = 'medium') {
  try {
    console.log(`   🎲 Generating ${gridSize} puzzle...`);
    
    const puzzle = await generateRandomPuzzle(gridSize, difficulty);
    
    if (!puzzle) {
      return null;
    }
    
    // Save to database
    const { data, error } = await supabase
      .from('daily_puzzles')
      .insert({
        date,
        grid_size: gridSize,
        constraints_data: {
          rowConstraints: puzzle.rowConstraints,
          colConstraints: puzzle.colConstraints
        },
        solutions: {}, // Will be populated later if needed
        difficulty_score: puzzle.difficulty,
        difficulty_breakdown: puzzle.difficultyBreakdown,
        puzzle_data: puzzle
      })
      .select()
      .single();

    if (error) {
      console.error(`   ❌ Database error for ${gridSize}:`, error.message);
      return null;
    }

    return data;
  } catch (error) {
    console.error(`   ❌ Error generating ${gridSize} puzzle:`, error.message);
    return null;
  }
}

/**
 * Generate all daily puzzles for a date
 */
async function generateAllDailyPuzzles(date) {
  const gridSizes = ['2x2', '3x3', '4x4'];
  const difficulties = ['easy', 'medium', 'hard'];
  
  const puzzles = [];
  const errors = [];
  
  for (let i = 0; i < gridSizes.length; i++) {
    const gridSize = gridSizes[i];
    const difficulty = difficulties[i];
    
    try {
      const puzzle = await generateDailyPuzzle(date, gridSize, difficulty);
      puzzles.push(puzzle);
      
      if (!puzzle) {
        errors.push(`Failed to generate ${gridSize} puzzle`);
      }
    } catch (error) {
      puzzles.push(null);
      errors.push(`${gridSize}: ${error.message}`);
    }
  }
  
  const successCount = puzzles.filter(p => p !== null).length;
  
  return {
    success: successCount === 3,
    puzzles,
    errors
  };
}

/**
 * Check if daily puzzles already exist for a date
 */
async function checkDailyPuzzlesExist(date) {
  try {
    const { data, error } = await supabase
      .from('daily_puzzles')
      .select('grid_size')
      .eq('date', date);

    if (error) {
      console.error('Error checking existing puzzles:', error.message);
      return { '2x2': false, '3x3': false, '4x4': false };
    }

    const existing = data || [];
    return {
      '2x2': existing.some(p => p.grid_size === '2x2'),
      '3x3': existing.some(p => p.grid_size === '3x3'),
      '4x4': existing.some(p => p.grid_size === '4x4')
    };
  } catch (error) {
    console.error('Error checking existing puzzles:', error.message);
    return { '2x2': false, '3x3': false, '4x4': false };
  }
}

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
Daily Puzzle Generator (Simple)

Usage:
  node scripts/generate-daily-puzzles-simple.mjs [date] [options]

Arguments:
  date        Target date in YYYY-MM-DD format (default: tomorrow)

Options:
  --force     Force regeneration even if puzzles already exist
  --help, -h  Show this help message

Examples:
  node scripts/generate-daily-puzzles-simple.mjs              # Generate for tomorrow
  node scripts/generate-daily-puzzles-simple.mjs 2025-01-15  # Generate for specific date
  node scripts/generate-daily-puzzles-simple.mjs --force     # Force regenerate tomorrow's puzzles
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
      console.error('Please use YYYY-MM-DD format (e.g., 2025-01-15)');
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
  
  console.log('🎯 Daily Puzzle Generator (Simple)');
  console.log('=================================');
  console.log(`📅 Target date: ${date}`);
  console.log(`🔧 Force mode: ${force ? 'ON' : 'OFF'}`);
  console.log('');

  try {
    // Check if puzzles already exist
    console.log('🔍 Checking existing puzzles...');
    const existing = await checkDailyPuzzlesExist(date);
    
    const existingCount = Object.values(existing).filter(Boolean).length;
    const existingGrids = Object.entries(existing)
      .filter(([_, exists]) => exists)
      .map(([size, _]) => size);

    if (existingCount > 0) {
      console.log(`⚠️  Found ${existingCount} existing puzzle(s): ${existingGrids.join(', ')}`);
      
      if (force) {
        console.log('🗑️  Force mode: Deleting existing puzzles...');
        const { error: deleteError } = await supabase
          .from('daily_puzzles')
          .delete()
          .eq('date', date);
          
        if (deleteError) {
          console.error('❌ Failed to delete existing puzzles:', deleteError.message);
          process.exit(1);
        }
        console.log('✅ Existing puzzles deleted successfully.');
      } else if (existingCount === 3) {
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
      console.log('🔗 Check your Supabase dashboard to see the generated puzzles.');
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
