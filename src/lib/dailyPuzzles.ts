/**
 * Daily Puzzles API - Handles all daily puzzle operations
 * 
 * This module provides functions for:
 * - Fetching today's daily puzzle
 * - Saving/loading user progress 
 * - Generating new daily puzzles
 * - Managing puzzle completion
 */

import { supabase } from './supabase';
import { generateRandomPuzzle, puzzleGenerator } from './puzzleGenerator';
import { DifficultyAnalyzer } from './difficultySystem';
import { type Puzzle, type GridCell } from '@/types';

// Helper function to convert difficulty level to numeric score
// Updated to handle both legacy and new calculated difficulty scores
function getDifficultyScore(difficulty: string | number): number {
  if (typeof difficulty === 'number') return difficulty;
  
  switch (difficulty) {
    case 'easy': return 0.3;
    case 'medium': return 0.5;
    case 'hard': return 0.8;
    default: return 0.5;
  }
}

// Helper function to calculate actual difficulty score from puzzle analysis
async function calculateActualDifficultyScore(
  rowConstraints: string[],
  colConstraints: string[]
): Promise<number> {
  try {
    // Ensure puzzle generator is initialized
    await puzzleGenerator.initialize();
    const allPokemon = puzzleGenerator.getAllPokemon();
    
    if (allPokemon.length > 0) {
      const difficultyAnalysis = await DifficultyAnalyzer.analyzePuzzleDifficulty(
        rowConstraints,
        colConstraints,
        allPokemon
      );
      
      // Convert to 0-1 scale like the UI: (averageCellDifficulty / 6)
      const calculatedScore = difficultyAnalysis.averageCellDifficulty / 6;
      console.log(`📊 Calculated actual difficulty: ${Math.round(calculatedScore * 100)}% (${difficultyAnalysis.averageCellDifficulty.toFixed(1)}/6)`);
      return calculatedScore;
    }
  } catch (error) {
    console.warn('Could not calculate actual difficulty, using fallback:', error);
  }
  
  // Fallback to medium difficulty
  return 0.5;
}

// Types for daily puzzle system
export interface DailyPuzzle {
  id: number;
  date: string;
  grid_size: '2x2' | '3x3' | '4x4';
  constraints_data: {
    rowConstraints: string[];
    colConstraints: string[];
  };
  difficulty_score: number;
  difficulty_breakdown: {
    easy: number;
    medium: number;
    hard: number;
  };
  puzzle_data: any; // Store the generated puzzle data
}

export interface DailyPuzzleAttempt {
  id: number;
  daily_puzzle_id: number;
  grid_state: GridCell[][];
  is_completed: boolean;
  completion_time?: number;
  score?: number;
  hints_used: number;
  started_at: string;
  completed_at?: string;
}

export interface DailyPuzzleStats {
  totalCompleted: number;
  currentStreak: number;
  bestScore: number;
  averageTime: number;
}

/**
 * Get today's daily puzzle for a specific grid size
 */
export async function getTodaysPuzzle(gridSize: '2x2' | '3x3' | '4x4'): Promise<DailyPuzzle | null> {
  try {
    const clientDate = new Date().toISOString().split('T')[0];
    
    const { data, error } = await supabase.rpc('get_todays_puzzle', {
      puzzle_grid_size: gridSize
    });

    if (error) {
      console.error('Error fetching today\'s puzzle:', error);
      return null;
    }

    if (!data || data.length === 0) {
      // Fallback: Try to fetch using the client's date
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('daily_puzzles')
        .select('id, date, grid_size, constraints_data, difficulty_score, difficulty_breakdown, puzzle_data')
        .eq('date', clientDate)
        .eq('grid_size', gridSize)
        .single();
      
      if (fallbackError || !fallbackData) {
        console.log(`No daily puzzle found for ${gridSize} on ${clientDate}`);
        return null;
      }
      
      return fallbackData as DailyPuzzle;
    }

    return data[0] as DailyPuzzle;
  } catch (error) {
    console.error('Failed to fetch today\'s puzzle:', error);
    return null;
  }
}

/**
 * Get user's current attempt for today's puzzle
 */
export async function getUserDailyAttempt(gridSize: '2x2' | '3x3' | '4x4'): Promise<DailyPuzzleAttempt | null> {
  try {
    // First try to get authenticated user's attempt
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      const { data, error } = await supabase.rpc('get_user_daily_attempt', {
        puzzle_grid_size: gridSize
      });

      if (error) {
        console.error('Error fetching user attempt:', error);
      } else if (data && data.length > 0) {
        return data[0] as DailyPuzzleAttempt;
      }
    }

    // Fallback to local storage for unauthenticated users
    const today = new Date().toISOString().split('T')[0];
    const storageKey = `daily-puzzle-attempt-${today}-${gridSize}`;
    const stored = localStorage.getItem(storageKey);
    
    if (stored) {
      const attempt = JSON.parse(stored);
      return attempt as DailyPuzzleAttempt;
    }

    return null;
  } catch (error) {
    console.error('Failed to get user daily attempt:', error);
    return null;
  }
}

/**
 * Save user's attempt/progress for today's puzzle
 */
export async function saveUserAttempt(
  dailyPuzzleId: number,
  gridState: GridCell[][],
  hintsUsed: number = 0,
  isCompleted: boolean = false,
  completionTime?: number,
  score?: number,
  gridSize: '2x2' | '3x3' | '4x4' = '3x3'
): Promise<DailyPuzzleAttempt | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    const attemptData = {
      id: dailyPuzzleId, // Use puzzle ID as attempt ID for local storage
      daily_puzzle_id: dailyPuzzleId,
      grid_state: gridState,
      is_completed: isCompleted,
      completion_time: completionTime,
      score: score,
      hints_used: hintsUsed,
      started_at: new Date().toISOString(),
      completed_at: isCompleted ? new Date().toISOString() : undefined
    };

    if (user) {
      // Save to database for authenticated users
      const { data, error } = await supabase
        .from('daily_puzzle_attempts')
        .upsert({
          user_id: user.id,
          daily_puzzle_id: dailyPuzzleId,
          grid_state: gridState,
          is_completed: isCompleted,
          completion_time: completionTime,
          score: score,
          hints_used: hintsUsed,
          started_at: attemptData.started_at,
          completed_at: attemptData.completed_at
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving user attempt:', error);
      } else {
        console.log('💾 Saved daily puzzle progress to database');
        return data as DailyPuzzleAttempt;
      }
    }

    // Fallback to local storage for unauthenticated users or if database fails
    const today = new Date().toISOString().split('T')[0];
    const storageKey = `daily-puzzle-attempt-${today}-${gridSize}`;
    
    localStorage.setItem(storageKey, JSON.stringify(attemptData));
    console.log('💾 Saved daily puzzle progress to local storage');
    
    return attemptData as DailyPuzzleAttempt;
  } catch (error) {
    console.error('Failed to save user attempt:', error);

    return null;
  }
}

/**
 * Generate and save a new daily puzzle for a specific date and grid size
 * This function is typically called by a scheduled job
 */
export async function generateDailyPuzzle(
  date: string,
  gridSize: '2x2' | '3x3' | '4x4',
  difficultyTarget: 'easy' | 'medium' | 'hard' = 'medium'
): Promise<DailyPuzzle | null> {
  console.log(`🎯 Generating daily puzzle for ${date} (${gridSize}, ${difficultyTarget})`);
  
  const startTime = Date.now();
  let generationAttempts = 0;
  let fallbackUsed = false;
  
  try {
    // Generate puzzle using existing system
    const result = await generateRandomPuzzle(gridSize, difficultyTarget);
    generationAttempts = 1; // We don't track attempts in this context
    fallbackUsed = false; // We don't track fallback usage in this context
    
    if (!result) {
      console.error('Failed to generate puzzle');
      return null;
    }

    const puzzle = result;
    const generationTime = Date.now() - startTime;

    // Calculate ACTUAL difficulty analysis for accurate scoring
    let calculatedDifficultyScore = getDifficultyScore(puzzle.difficulty); // fallback
    try {
      const actualDifficultyScore = await calculateActualDifficultyScore(
        puzzle.constraints.rows,
        puzzle.constraints.columns
      );
      calculatedDifficultyScore = actualDifficultyScore;
    } catch (error) {
      console.warn('Could not calculate actual difficulty, using fallback:', error);
    }

    // Prepare data for database
    const puzzleData: DailyPuzzle = {
      id: 0, // Will be set by database
      date,
      grid_size: gridSize,
      constraints_data: {
        rowConstraints: puzzle.constraints.rows,
        colConstraints: puzzle.constraints.columns
      },
      difficulty_score: calculatedDifficultyScore, // Use calculated value!
      difficulty_breakdown: { easy: 0, medium: 0, hard: 0 },
      puzzle_data: puzzle
    };

    // Save to database
    const { data, error } = await supabase
      .from('daily_puzzles')
      .insert({
        date,
        grid_size: gridSize,
        constraints_data: puzzleData.constraints_data,
        solutions: puzzle.solution || {},
        difficulty_score: calculatedDifficultyScore, // Use calculated value here too!
        difficulty_breakdown: { easy: 0, medium: 0, hard: 0 },
        puzzle_data: puzzle
      })
      .select()
      .single();

    if (error) {
      console.error('Error saving daily puzzle:', error);
      return null;
    }

    // Save generation statistics
    await supabase
      .from('puzzle_generation_stats')
      .insert({
        date,
        grid_size: gridSize,
        generation_attempts: generationAttempts,
        generation_time_ms: generationTime,
        fallback_used: fallbackUsed,
        difficulty_target: difficultyTarget,
        difficulty_achieved: puzzle.difficulty
      });

    console.log(`✅ Successfully generated daily puzzle for ${date} (${gridSize})`);
    console.log(`📊 Stats: ${generationAttempts} attempts, ${generationTime}ms, fallback: ${fallbackUsed}`);

    return {
      ...puzzleData,
      id: data.id
    };
  } catch (error) {
    console.error('Failed to generate daily puzzle:', error);
    
    // Save failed generation stats
    await supabase
      .from('puzzle_generation_stats')
      .insert({
        date,
        grid_size: gridSize,
        generation_attempts: generationAttempts,
        generation_time_ms: Date.now() - startTime,
        fallback_used: false,
        difficulty_target: difficultyTarget,
        difficulty_achieved: 0
      });
    
    return null;
  }
}

/**
 * Generate daily puzzles for all grid sizes for a specific date
 */
export async function generateAllDailyPuzzles(date: string): Promise<{
  success: boolean;
  puzzles: (DailyPuzzle | null)[];
  errors: string[];
}> {
  
  
  const gridSizes: ('2x2' | '3x3' | '4x4')[] = ['2x2', '3x3', '4x4'];
  const difficulties: ('easy' | 'medium' | 'hard')[] = ['easy', 'medium', 'hard'];
  
  const puzzles: (DailyPuzzle | null)[] = [];
  const errors: string[] = [];

  // Generate one puzzle for each grid size, cycling through difficulties
  for (let i = 0; i < gridSizes.length; i++) {
    const gridSize = gridSizes[i];
    const difficulty = difficulties[i % difficulties.length];
    
    try {
      const puzzle = await generateDailyPuzzle(date, gridSize, difficulty);
      puzzles.push(puzzle);
      
      if (!puzzle) {
        errors.push(`Failed to generate ${gridSize} puzzle`);
      }
    } catch (error) {
      errors.push(`Error generating ${gridSize} puzzle: ${error}`);
      puzzles.push(null);
    }
  }

  const successCount = puzzles.filter(p => p !== null).length;
  const success = successCount === gridSizes.length;

  console.log(`📊 Daily puzzle generation complete: ${successCount}/${gridSizes.length} successful`);
  
  return {
    success,
    puzzles,
    errors
  };
}

/**
 * Check if daily puzzles exist for a specific date
 */
export async function checkDailyPuzzlesExist(date: string): Promise<{
  '2x2': boolean;
  '3x3': boolean;
  '4x4': boolean;
}> {
  try {
    const { data, error } = await supabase
      .from('daily_puzzles')
      .select('grid_size')
      .eq('date', date);

    if (error) {
      console.error('Error checking daily puzzles:', error);
      return { '2x2': false, '3x3': false, '4x4': false };
    }

    const existingGridSizes = data.map((p: any) => p.grid_size);
    
    return {
      '2x2': existingGridSizes.includes('2x2'),
      '3x3': existingGridSizes.includes('3x3'),
      '4x4': existingGridSizes.includes('4x4')
    };
  } catch (error) {
    console.error('Failed to check daily puzzles:', error);
    return { '2x2': false, '3x3': false, '4x4': false };
  }
}

/**
 * Get user's daily puzzle statistics
 */
export async function getUserDailyStats(): Promise<DailyPuzzleStats | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      // For unauthenticated users, return basic stats from local storage
      return {
        totalCompleted: 0,
        currentStreak: 0,
        bestScore: 0,
        averageTime: 0
      };
    }

    // Get stats from database
    const { data, error } = await supabase.rpc('get_user_daily_stats', {
      user_id: user.id
    });

    if (error) {
      console.error('Error fetching user stats:', error);
      return null;
    }

    return data as DailyPuzzleStats;
  } catch (error) {
    console.error('Failed to get user daily stats:', error);
    return null;
  }
}

/**
 * Calculate legacy daily puzzle score (for backward compatibility)
 */
export function calculateDailyPuzzleScore(
  difficulty: number,
  completionTime: number,
  hintsUsed: number,
  gridSize: '2x2' | '3x3' | '4x4'
): number {
  const gridDimension = parseInt(gridSize.charAt(0));
  
  // Base score increases with grid size
  const baseScores = { '2x2': 500, '3x3': 1000, '4x4': 2000 };
  const baseScore = baseScores[gridSize];
  
  // Difficulty multiplier (0.3 to 1.0)
  const difficultyMultiplier = Math.max(0.3, Math.min(1.0, difficulty));
  
  // Time bonus - faster completion gets higher bonus
  const idealTimes = { '2x2': 30, '3x3': 90, '4x4': 180 }; // seconds
  const idealTime = idealTimes[gridSize];
  const timeBonus = Math.max(0, (idealTime - completionTime) * 10);
  
  // Hint penalty
  const hintPenalty = hintsUsed * 100;
  
  // Calculate final score
  const finalScore = Math.max(50, Math.round(
    (baseScore * difficultyMultiplier) + timeBonus - hintPenalty
  ));
  
  return finalScore;
}