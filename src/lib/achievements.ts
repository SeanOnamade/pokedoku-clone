import { supabase } from './supabase';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  category: 'collection' | 'type' | 'generation' | 'special' | 'milestone' | 'performance';
  emoji: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  requirements: any;
  total_required: number;
  sort_order: number;
  is_active: boolean;
}

export interface UserAchievementProgress {
  achievement_id: string;
  current_progress: number;
  total_required: number;
  progress_data: any;
  completed_at: string | null;
  first_progress_at: string;
  updated_at: string;
  achievement?: Achievement; // Joined data
}

export class AchievementService {
  
  // Get all achievements
  static async getAllAchievements(): Promise<Achievement[]> {
    const { data, error } = await supabase
      .from('achievements')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    
    if (error) throw error;
    return data || [];
  }

  // Get user's achievement progress
  static async getUserProgress(userId: string): Promise<UserAchievementProgress[]> {
    const { data, error } = await supabase
      .from('user_achievement_progress')
      .select(`
        *,
        achievement:achievements(*)
      `)
      .eq('user_id', userId);
    
    if (error) throw error;
    return data || [];
  }

  // Record Pokemon usage and update achievements
  static async recordPokemonUsage(userId: string, pokemonIds: number[]): Promise<string[]> {
    try {
      // Get all achievements to check
      const achievements = await this.getAllAchievements();
      const newUnlocks: string[] = [];

      // Get user's current progress
      const currentProgress = await this.getUserProgress(userId);
      const progressMap = new Map(currentProgress.map(p => [p.achievement_id, p]));

      // Get user's historical Pokemon usage
      const { data: completions } = await supabase
        .from('user_puzzle_completions')
        .select('pokemon_used')
        .eq('user_id', userId);

      // Combine all Pokemon ever used (including current)
      const allPokemonUsed = new Set<number>();
      completions?.forEach((c: any) => {
        c.pokemon_used?.forEach((id: number) => allPokemonUsed.add(id));
      });
      pokemonIds.forEach(id => allPokemonUsed.add(id));

      // Check each achievement
      for (const achievement of achievements) {
        const progress = await this.calculateProgress(achievement, Array.from(allPokemonUsed), userId);
        const currentProg = progressMap.get(achievement.id);
        
        // Update if progress changed or is new
        if (!currentProg || currentProg.current_progress < progress.current) {
          const { data } = await supabase.rpc('update_achievement_progress', {
            p_user_id: userId,
            p_achievement_id: achievement.id,
            p_progress: progress.current,
            p_total_required: achievement.total_required,
            p_progress_data: progress.data
          });

          // Check if this was a new unlock
          if (data && progress.current >= achievement.total_required) {
            newUnlocks.push(achievement.id);
          } else if (currentProg && currentProg.current_progress < progress.current) {
            // Progress made (but not completed) - dispatch progress event
            window.dispatchEvent(new CustomEvent('achievementProgress', {
              detail: { 
                achievementId: achievement.id,
                oldProgress: currentProg.current_progress,
                newProgress: progress.current,
                totalRequired: achievement.total_required
              }
            }));
          }
        }
      }

      return newUnlocks;
    } catch (error) {
      console.error('Error recording Pokemon usage:', error);
      return [];
    }
  }

  // Calculate progress for a specific achievement
  private static async calculateProgress(
    achievement: Achievement, 
    allPokemonUsed: number[], 
    userId: string
  ): Promise<{ current: number; data: any }> {
    const req = achievement.requirements;

    switch (achievement.category) {
      case 'collection':
        if (req.pokemon_ids) {
          // Specific Pokemon required (like legendary birds)
          const foundPokemon = req.pokemon_ids.filter((id: number) => allPokemonUsed.includes(id));
          return {
            current: foundPokemon.length,
            data: { found_pokemon: foundPokemon }
          };
        }
        break;

      case 'type':
        if (req.types) {
          // Type Master - all types
          const typesUsed = await this.getTypesFromPokemon(allPokemonUsed);
          const foundTypes = req.types.filter((type: string) => typesUsed.includes(type));
          return {
            current: foundTypes.length,
            data: { types_used: foundTypes }
          };
        } else if (req.type && req.unique_pokemon) {
          // Type Expert - unique Pokemon of a type
          const typeCount = await this.getUniqueTypeCount(req.type, allPokemonUsed);
          return {
            current: typeCount,
            data: { type: req.type }
          };
        } else if (req.type === 'type_variety') {
          // Type Variety - use Pokemon of different types
          const typesUsed = await this.getTypesFromPokemon(allPokemonUsed);
          return {
            current: typesUsed.length,
            data: { types_used: typesUsed }
          };
        }
        break;

      case 'generation':
        if (req.generations) {
          // All generations
          const gensUsed = await this.getGenerationsFromPokemon(allPokemonUsed);
          const foundGens = req.generations.filter((gen: number) => gensUsed.includes(gen));
          return {
            current: foundGens.length,
            data: { generations_used: foundGens }
          };
        } else if (req.region && req.unique_pokemon) {
          // Region-specific achievements (like Kanto Explorer)
          const count = await this.getRegionCount(req.region, allPokemonUsed);
          return {
            current: count,
            data: { region: req.region }
          };
        }
        break;

      case 'special':
        if (req.category && req.unique_pokemon) {
          // Special categories like fossil, baby, legendary
          const count = await this.getSpecialCategoryCount(req.category, allPokemonUsed);
          return {
            current: count,
            data: { category: req.category }
          };
        } else if (req.evolution_stage && req.unique_pokemon) {
          // Evolution stage achievements
          const count = await this.getEvolutionStageCount(req.evolution_stage, allPokemonUsed);
          return {
            current: count,
            data: { evolution_stage: req.evolution_stage }
          };
        }
        break;

      case 'milestone':
        if (req.type === 'puzzle_count_total') {
          // Total puzzle completion count
          const count = await this.getUserPuzzleCount(userId);
          return {
            current: count,
            data: { puzzle_count: count }
          };
        } else if (req.type === 'daily_puzzle_count') {
          // Daily puzzle completion count
          const count = await this.getUserDailyPuzzleCount(userId);
          return {
            current: count,
            data: { daily_puzzle_count: count }
          };
        }
        break;

      case 'performance':
        if (req.type === 'completion_time') {
          // Fast completion achievements
          const hasFastCompletion = await this.checkFastCompletion(userId, req.grid_size, req.max_time);
          return {
            current: hasFastCompletion ? 1 : 0,
            data: { grid_size: req.grid_size, max_time: req.max_time }
          };
        } else if (req.type === 'grade_count') {
          // Grade-based achievements (like S+ count)
          const count = await this.getGradeCount(userId, req.grade);
          return {
            current: count,
            data: { grade: req.grade }
          };
        } else if (req.type === 'no_hints_count') {
          // No hints achievements
          const count = await this.getNoHintsCount(userId);
          return {
            current: count,
            data: { no_hints: true }
          };
        } else if (req.type === 'daily_streak') {
          // Daily streak achievements
          const streak = await this.getCurrentDailyStreak(userId);
          return {
            current: streak,
            data: { streak: streak }
          };
        }
        break;
    }

    return { current: 0, data: {} };
  }

  // Helper methods for progress calculation
  private static async getTypesFromPokemon(pokemonIds: number[]): Promise<string[]> {
    if (pokemonIds.length === 0) return [];
    
    const { data } = await supabase
      .from('pokemon')
      .select('types')
      .in('id', pokemonIds);

    const types = new Set<string>();
    data?.forEach((p: any) => {
      p.types?.forEach((type: string) => types.add(type));
    });

    return Array.from(types);
  }

  private static async getUniqueTypeCount(type: string, pokemonIds: number[]): Promise<number> {
    if (pokemonIds.length === 0) return 0;
    
    const { data } = await supabase
      .from('pokemon')
      .select('id')
      .in('id', pokemonIds)
      .contains('types', [type]);

    return data?.length || 0;
  }

  private static async getGenerationsFromPokemon(pokemonIds: number[]): Promise<number[]> {
    if (pokemonIds.length === 0) return [];
    
    const { data } = await supabase
      .from('pokemon')
      .select('generation')
      .in('id', pokemonIds);

    const generations = new Set<number>();
    data?.forEach((p: any) => generations.add(p.generation));

    return Array.from(generations);
  }

  private static async getSpecialCategoryCount(category: string, pokemonIds: number[]): Promise<number> {
    if (pokemonIds.length === 0) return 0;
    
    let field: string;
    switch (category) {
      case 'fossil': field = 'is_fossil'; break;
      case 'baby': field = 'is_baby'; break;
      case 'legendary': field = 'is_legendary'; break;
      default: return 0;
    }

    const { data } = await supabase
      .from('pokemon')
      .select('id')
      .in('id', pokemonIds)
      .eq(field, true);

    return data?.length || 0;
  }

  private static async getRegionCount(region: string, pokemonIds: number[]): Promise<number> {
    if (pokemonIds.length === 0) return 0;
    
    const { data } = await supabase
      .from('pokemon')
      .select('id')
      .in('id', pokemonIds)
      .ilike('region', region);

    return data?.length || 0;
  }

  private static async getEvolutionStageCount(stage: string, pokemonIds: number[]): Promise<number> {
    if (pokemonIds.length === 0) return 0;
    
    const { data } = await supabase
      .from('pokemon')
      .select('id')
      .in('id', pokemonIds)
      .ilike('evolution_stage', stage);

    return data?.length || 0;
  }

  private static async getUserPuzzleCount(userId: string): Promise<number> {
    const { data } = await supabase
      .from('user_puzzle_completions')
      .select('id')
      .eq('user_id', userId);

    return data?.length || 0;
  }

  private static async getUserDailyPuzzleCount(userId: string): Promise<number> {
    const { data } = await supabase
      .from('user_puzzle_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('is_daily', true);

    return data?.length || 0;
  }

  private static async checkFastCompletion(userId: string, gridSize: string, maxTime: number): Promise<boolean> {
    const { data } = await supabase
      .from('user_puzzle_completions')
      .select('completion_time')
      .eq('user_id', userId)
      .eq('grid_size', gridSize)
      .lte('completion_time', maxTime)
      .limit(1);

    return (data?.length || 0) > 0;
  }

  private static async getGradeCount(userId: string, grade: string): Promise<number> {
    const { data } = await supabase
      .from('user_puzzle_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('grade', grade);

    return data?.length || 0;
  }

  private static async getNoHintsCount(userId: string): Promise<number> {
    const { data } = await supabase
      .from('user_puzzle_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('hints_used', 0);

    return data?.length || 0;
  }

  private static async getCurrentDailyStreak(userId: string): Promise<number> {
    // Get all daily puzzle completions ordered by date
    const { data } = await supabase
      .from('user_puzzle_completions')
      .select('created_at')
      .eq('user_id', userId)
      .eq('puzzle_type', 'daily')
      .order('created_at', { ascending: false });

    if (!data || data.length === 0) return 0;

    // Calculate streak from most recent backwards
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0); // Start of today

    for (const completion of data) {
      const completionDate = new Date(completion.created_at);
      completionDate.setHours(0, 0, 0, 0);

      // Check if this completion is for the expected date
      if (completionDate.getTime() === currentDate.getTime()) {
        streak++;
        // Move to previous day
        currentDate.setDate(currentDate.getDate() - 1);
      } else if (completionDate.getTime() < currentDate.getTime()) {
        // Gap in streak, stop counting
        break;
      }
      // If completionDate > currentDate, keep looking for current day
    }

    return streak;
  }

  // Get achievement statistics
  static async getAchievementStats(userId: string) {
    const progress = await this.getUserProgress(userId);
    const completed = progress.filter(p => p.completed_at).length;
    const total = progress.length;
    const rarityCount = {
      common: 0,
      rare: 0, 
      epic: 0,
      legendary: 0
    };

    progress.forEach(p => {
      if (p.completed_at && p.achievement?.rarity) {
        rarityCount[p.achievement.rarity]++;
      }
    });

    return {
      completed,
      total,
      completion_percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      rarity_breakdown: rarityCount
    };
  }
}
