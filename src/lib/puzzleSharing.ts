import { supabase } from './supabase';

export interface SharedPuzzle {
  id: number;
  share_code: string;
  creator_id: string | null;
  title: string;
  description: string | null;
  grid_size: '2x2' | '3x3' | '4x4';
  constraints: any;
  difficulty_score: number | null;
  play_count: number;
  total_ratings: number;
  average_rating: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  creator?: {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
  };
}

export interface SharedPuzzleCompletion {
  id: number;
  shared_puzzle_id: number;
  user_id: string;
  completion_time: number | null;
  grade: string | null;
  hints_used: number;
  pokemon_used: number[] | null;
  completed_at: string;
}

export interface SharedPuzzleRating {
  id: number;
  shared_puzzle_id: number;
  user_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSharedPuzzleParams {
  title: string;
  description?: string;
  grid_size: '2x2' | '3x3' | '4x4';
  constraints: any;
  difficulty_score?: number;
}

export interface SharedPuzzleFilters {
  sort_by?: 'newest' | 'popular' | 'highest_rated' | 'most_played';
  grid_size?: '2x2' | '3x3' | '4x4';
  creator_id?: string;
  featured_only?: boolean;
  limit?: number;
  offset?: number;
}

export class PuzzleSharingService {
  
  // Create a new shared puzzle
  static async createSharedPuzzle(params: CreateSharedPuzzleParams): Promise<SharedPuzzle> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User must be authenticated to share puzzles');

    const { data, error } = await supabase
      .from('shared_puzzles')
      .insert({
        creator_id: user.id,
        title: params.title,
        description: params.description || null,
        grid_size: params.grid_size,
        constraints: params.constraints,
        difficulty_score: params.difficulty_score || null
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  }

  // Get a shared puzzle by its share code
  static async getSharedPuzzleByCode(shareCode: string): Promise<SharedPuzzle | null> {
    const { data, error } = await supabase
      .from('shared_puzzles')
      .select('*')
      .eq('share_code', shareCode.toUpperCase())
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }
    return data;
  }

  // Get shared puzzles with filters
  static async getSharedPuzzles(filters: SharedPuzzleFilters = {}): Promise<SharedPuzzle[]> {
    let query = supabase
      .from('shared_puzzles')
      .select('*');

    // Apply filters
    if (filters.grid_size) {
      query = query.eq('grid_size', filters.grid_size);
    }
    if (filters.creator_id) {
      query = query.eq('creator_id', filters.creator_id);
    }
    if (filters.featured_only) {
      query = query.eq('is_featured', true);
    }

    // Apply sorting
    switch (filters.sort_by) {
      case 'popular':
        query = query.order('play_count', { ascending: false });
        break;
      case 'highest_rated':
        query = query.order('average_rating', { ascending: false });
        break;
      case 'most_played':
        query = query.order('play_count', { ascending: false });
        break;
      case 'newest':
      default:
        query = query.order('created_at', { ascending: false });
        break;
    }

    // Apply pagination
    if (filters.offset) {
      query = query.range(filters.offset, (filters.offset + (filters.limit || 20)) - 1);
    } else if (filters.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  // Record a puzzle completion
  static async recordCompletion(
    shareCode: string,
    completion: {
      completion_time?: number;
      grade?: string;
      hints_used?: number;
      pokemon_used?: number[];
    }
  ): Promise<SharedPuzzleCompletion> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User must be authenticated to record completions');

    // First get the puzzle ID
    const puzzle = await this.getSharedPuzzleByCode(shareCode);
    if (!puzzle) throw new Error('Shared puzzle not found');

    const { data, error } = await supabase
      .from('shared_puzzle_completions')
      .upsert({
        shared_puzzle_id: puzzle.id,
        user_id: user.id,
        completion_time: completion.completion_time || null,
        grade: completion.grade || null,
        hints_used: completion.hints_used || 0,
        pokemon_used: completion.pokemon_used || null
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  }

  // Increment play count when someone starts playing a shared puzzle
  static async incrementPlayCount(shareCode: string): Promise<void> {
    const { data, error } = await supabase
      .rpc('increment_shared_puzzle_play_count', {
        share_code_param: shareCode
      });

    if (error) {
      console.error('Failed to increment play count:', error);
      // Don't throw error - play count is not critical for functionality
    }
  }

  // Rate a shared puzzle
  static async ratePuzzle(
    shareCode: string,
    rating: number,
    reviewText?: string
  ): Promise<SharedPuzzleRating> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User must be authenticated to rate puzzles');

    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5');
    }

    // First get the puzzle ID
    const puzzle = await this.getSharedPuzzleByCode(shareCode);
    if (!puzzle) throw new Error('Shared puzzle not found');

    const { data, error } = await supabase
      .from('shared_puzzle_ratings')
      .upsert({
        shared_puzzle_id: puzzle.id,
        user_id: user.id,
        rating: rating,
        review_text: reviewText || null
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  }

  // Get user's completions for shared puzzles
  static async getUserCompletions(userId?: string): Promise<SharedPuzzleCompletion[]> {
    let targetUserId = userId;
    
    if (!targetUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      targetUserId = user.id;
    }

    const { data, error } = await supabase
      .from('shared_puzzle_completions')
      .select(`
        *,
        shared_puzzle:shared_puzzles(*)
      `)
      .eq('user_id', targetUserId)
      .order('completed_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // Get user's created puzzles
  static async getUserCreatedPuzzles(userId?: string): Promise<SharedPuzzle[]> {
    let targetUserId = userId;
    
    if (!targetUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      targetUserId = user.id;
    }

    const { data, error } = await supabase
      .from('shared_puzzles')
      .select('*')
      .eq('creator_id', targetUserId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  // Get puzzle completion stats
  static async getPuzzleStats(shareCode: string): Promise<{
    total_completions: number;
    average_time: number | null;
    grade_distribution: Record<string, number>;
    average_hints_used: number;
  }> {
    const puzzle = await this.getSharedPuzzleByCode(shareCode);
    if (!puzzle) throw new Error('Shared puzzle not found');

    const { data: completions, error } = await supabase
      .from('shared_puzzle_completions')
      .select('completion_time, grade, hints_used')
      .eq('shared_puzzle_id', puzzle.id);

    if (error) throw error;

    const stats = {
      total_completions: completions?.length || 0,
      average_time: null as number | null,
      grade_distribution: {} as Record<string, number>,
      average_hints_used: 0
    };

    if (completions && completions.length > 0) {
      // Calculate average time (only for completed puzzles with time)
      const timedCompletions = completions.filter((c: any) => c.completion_time);
      if (timedCompletions.length > 0) {
        stats.average_time = Math.round(
          timedCompletions.reduce((sum: number, c: any) => sum + c.completion_time, 0) / timedCompletions.length
        );
      }

      // Calculate grade distribution
      const gradeCount = {} as Record<string, number>;
      completions.forEach((c: any) => {
        if (c.grade) {
          gradeCount[c.grade] = (gradeCount[c.grade] || 0) + 1;
        }
      });
      stats.grade_distribution = gradeCount;

      // Calculate average hints used
      stats.average_hints_used = Math.round(
        (completions.reduce((sum: number, c: any) => sum + (c.hints_used || 0), 0) / completions.length) * 10
      ) / 10;
    }

    return stats;
  }

  // Delete a shared puzzle (creator only)
  static async deleteSharedPuzzle(shareCode: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User must be authenticated');

    const { error } = await supabase
      .from('shared_puzzles')
      .delete()
      .eq('share_code', shareCode.toUpperCase())
      .eq('creator_id', user.id);

    if (error) throw error;
  }

  // Update a shared puzzle (creator only)
  static async updateSharedPuzzle(
    shareCode: string,
    updates: Partial<Pick<SharedPuzzle, 'title' | 'description'>>
  ): Promise<SharedPuzzle> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User must be authenticated');

    const { data, error } = await supabase
      .from('shared_puzzles')
      .update(updates)
      .eq('share_code', shareCode.toUpperCase())
      .eq('creator_id', user.id)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  }

  // Search shared puzzles
  static async searchSharedPuzzles(
    searchTerm: string,
    filters: SharedPuzzleFilters = {}
  ): Promise<SharedPuzzle[]> {
    let query = supabase
      .from('shared_puzzles')
      .select('*')
      .or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);

    // Apply other filters
    if (filters.grid_size) query = query.eq('grid_size', filters.grid_size);
    if (filters.featured_only) query = query.eq('is_featured', true);

    // Apply sorting
    switch (filters.sort_by) {
      case 'popular':
        query = query.order('play_count', { ascending: false });
        break;
      case 'highest_rated':
        query = query.order('average_rating', { ascending: false });
        break;
      default:
        query = query.order('created_at', { ascending: false });
        break;
    }

    if (filters.limit) query = query.limit(filters.limit);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }
}
