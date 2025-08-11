import { supabase } from './supabase';
import { PuzzleCompletion, PuzzleCompletionInsert, GalleryFilters, GalleryResponse, GalleryPagination } from '@/types/gallery';
import { calculatePerformancePercentage, ScoringFactors } from './scoring';
import { AchievementService } from './achievements';

/**
 * Extract Pokemon IDs from completed grid
 */
function extractPokemonIds(completedGrid: any[][]): number[] {
  const pokemonIds: number[] = [];
  for (const row of completedGrid) {
    for (const cell of row) {
      if (cell?.pokemon?.id) {
        pokemonIds.push(cell.pokemon.id);
      }
    }
  }
  return pokemonIds;
}

/**
 * Save a completed puzzle to the gallery
 */
export async function savePuzzleCompletion(completionData: {
  puzzleType: 'daily' | 'random';
  dailyPuzzleId?: number | null;
  gridSize: '2x2' | '3x3' | '4x4';
  completedGrid: any; // Grid with Pokemon data
  rowConstraints: any;
  columnConstraints: any;
  completionTime: number; // milliseconds
  score: number;
  grade: string;
  hintsUsed: number;
  wrongGuesses: number;
  difficultyScore?: number;
  scoringFactors?: ScoringFactors;
}): Promise<PuzzleCompletion | null> {
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('No authenticated user - cannot save puzzle completion');
      return null;
    }

    // Extract Pokemon IDs from the completed grid
    const pokemonUsed = extractPokemonIds(completionData.completedGrid);
    console.log(`🎯 Pokemon used in this puzzle:`, pokemonUsed);

    // Calculate performance percentage if scoring factors provided
    let performancePercentage: number | undefined;
    if (completionData.scoringFactors) {
      performancePercentage = Math.round(calculatePerformancePercentage(completionData.scoringFactors));
    }

    // Prepare insert data
    const insertData: PuzzleCompletionInsert = {
      user_id: user.id,
      puzzle_type: completionData.puzzleType,
      daily_puzzle_id: completionData.dailyPuzzleId || null,
      grid_size: completionData.gridSize,
      completed_grid: completionData.completedGrid,
      row_constraints: completionData.rowConstraints,
      column_constraints: completionData.columnConstraints,
      completion_time: completionData.completionTime,
      score: completionData.score,
      grade: completionData.grade,
      hints_used: completionData.hintsUsed,
      wrong_guesses: completionData.wrongGuesses,
      difficulty_score: completionData.difficultyScore,
      performance_percentage: performancePercentage,
      pokemon_used: pokemonUsed, // Track Pokemon used for achievements
    };

    // Insert into database
    const { data, error } = await supabase
      .from('user_puzzle_completions')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error('Error saving puzzle completion:', error);
      return null;
    }

    console.log('✅ Puzzle completion saved to gallery:', data.id);

    // Track Pokemon usage for achievements (async, don't wait)
    if (pokemonUsed.length > 0) {
      AchievementService.recordPokemonUsage(user.id, pokemonUsed)
        .then(newUnlocks => {
          if (newUnlocks.length > 0) {
            console.log('🏆 New achievements unlocked:', newUnlocks);
            // Dispatch custom event for toast notifications
            window.dispatchEvent(new CustomEvent('achievementUnlocked', {
              detail: { achievementIds: newUnlocks }
            }));
          }
        })
        .catch(err => {
          console.error('Error updating achievements:', err);
        });
    }

    return data as PuzzleCompletion;

  } catch (error) {
    console.error('Unexpected error saving puzzle completion:', error);
    return null;
  }
}

/**
 * Get user's puzzle completions for the gallery
 */
export async function getUserPuzzleCompletions(
  filters: GalleryFilters = {},
  page: number = 1,
  limit: number = 12
): Promise<GalleryResponse | null> {
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('No authenticated user - cannot fetch puzzle completions');
      return null;
    }

    // Build query
    let query = supabase
      .from('user_puzzle_completions')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false });

    // Apply filters
    if (filters.puzzleType && filters.puzzleType !== 'all') {
      query = query.eq('puzzle_type', filters.puzzleType);
    }

    if (filters.gridSize && filters.gridSize !== 'all') {
      query = query.eq('grid_size', filters.gridSize);
    }

    if (filters.grade && filters.grade !== 'all') {
      query = query.eq('grade', filters.grade);
    }

    if (filters.dateRange) {
      query = query
        .gte('completed_at', filters.dateRange.from.toISOString())
        .lte('completed_at', filters.dateRange.to.toISOString());
    }

    // Apply pagination
    const offset = (page - 1) * limit;
    query = query.range(offset, offset + limit - 1);

    // Execute query
    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching puzzle completions:', error);
      return null;
    }

    // Calculate pagination info
    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);

    const pagination: GalleryPagination = {
      page,
      limit,
      totalCount,
      totalPages,
    };

    console.log(`📚 Fetched ${data?.length || 0} puzzle completions (page ${page}/${totalPages})`);

    return {
      completions: (data as PuzzleCompletion[]) || [],
      pagination,
    };

  } catch (error) {
    console.error('Unexpected error fetching puzzle completions:', error);
    return null;
  }
}

/**
 * Get a specific puzzle completion by ID
 */
export async function getPuzzleCompletionById(id: string): Promise<PuzzleCompletion | null> {
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('No authenticated user - cannot fetch puzzle completion');
      return null;
    }

    const { data, error } = await supabase
      .from('user_puzzle_completions')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id) // Ensure user can only access their own completions
      .single();

    if (error) {
      console.error('Error fetching puzzle completion:', error);
      return null;
    }

    return data as PuzzleCompletion;

  } catch (error) {
    console.error('Unexpected error fetching puzzle completion:', error);
    return null;
  }
}

/**
 * Delete a puzzle completion
 */
export async function deletePuzzleCompletion(id: string): Promise<boolean> {
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('No authenticated user - cannot delete puzzle completion');
      return false;
    }

    const { error } = await supabase
      .from('user_puzzle_completions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id); // Ensure user can only delete their own completions

    if (error) {
      console.error('Error deleting puzzle completion:', error);
      return false;
    }

    console.log('🗑️ Puzzle completion deleted:', id);
    return true;

  } catch (error) {
    console.error('Unexpected error deleting puzzle completion:', error);
    return false;
  }
}

/**
 * Get user's gallery statistics
 */
export async function getUserGalleryStats(): Promise<{
  totalCompleted: number;
  dailyCompleted: number;
  randomCompleted: number;
  averageScore: number;
  bestScore: number;
  fastestTime: number | null;
  currentStreak: number;
  gradeDistribution: Record<string, number>;
  favoriteGridSize: string;
} | null> {
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return null;
    }

    const { data, error } = await supabase
      .from('user_puzzle_completions')
      .select('puzzle_type, score, grade, grid_size, completion_time, completed_at')
      .eq('user_id', user.id);

    if (error || !data) {
      console.error('Error fetching gallery stats:', error);
      return null;
    }

    const totalCompleted = data.length;
    const dailyCompleted = data.filter((p: any) => p.puzzle_type === 'daily').length;
    const randomCompleted = data.filter((p: any) => p.puzzle_type === 'random').length;
    const averageScore = data.reduce((sum: number, p: any) => sum + p.score, 0) / totalCompleted || 0;

    // Best score
    const bestScore = Math.max(...data.map((p: any) => p.score), 0);

    // Fastest completion time (in seconds)
    const fastestTime = data.reduce((fastest: number | null, p: any) => {
      if (!p.completion_time) return fastest;
      return fastest === null ? p.completion_time : Math.min(fastest, p.completion_time);
    }, null as number | null);

    // Calculate current streak (consecutive days)
    const currentStreak = calculateDailyStreak(data.filter((p: any) => p.puzzle_type === 'daily'));

    // Grade distribution
    const gradeDistribution: Record<string, number> = {};
    data.forEach((p: any) => {
      gradeDistribution[p.grade] = (gradeDistribution[p.grade] || 0) + 1;
    });

    // Favorite grid size (most used)
    const gridSizeCounts: Record<string, number> = {};
    data.forEach((p: any) => {
      gridSizeCounts[p.grid_size] = (gridSizeCounts[p.grid_size] || 0) + 1;
    });
    const favoriteGridSize = Object.entries(gridSizeCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || '3x3';

    return {
      totalCompleted,
      dailyCompleted,
      randomCompleted,
      averageScore: Math.round(averageScore),
      bestScore,
      fastestTime,
      currentStreak,
      gradeDistribution,
      favoriteGridSize,
    };

  } catch (error) {
    console.error('Unexpected error fetching gallery stats:', error);
    return null;
  }
}

/**
 * Calculate current daily puzzle streak
 */
function calculateDailyStreak(dailyPuzzles: any[]): number {
  if (dailyPuzzles.length === 0) return 0;

  // Sort by completion date (most recent first)
  const sortedPuzzles = dailyPuzzles
    .map((p: any) => new Date(p.completed_at))
    .sort((a, b) => b.getTime() - a.getTime());

  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0); // Start of today

  for (const puzzleDate of sortedPuzzles) {
    const puzzleDateOnly = new Date(puzzleDate);
    puzzleDateOnly.setHours(0, 0, 0, 0);

    const daysDiff = Math.floor((currentDate.getTime() - puzzleDateOnly.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff === streak) {
      // Consecutive day
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      // Break in streak
      break;
    }
  }

  return streak;
}
