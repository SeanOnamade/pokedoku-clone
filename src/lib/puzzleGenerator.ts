import { Pokemon, Constraint, Puzzle } from '@/types';
import { getAllPokemon, getPokemonByConstraints, isDatabasePopulated, convertSupabasePokemonToPokemon } from '@/lib/supabase';
import { ConstraintEngine } from './constraints';
import { PuzzleValidator } from './puzzleValidator';
import { pokeApiService } from './pokeapi';
import { DifficultyLevel, DifficultyAnalyzer, PuzzleDifficultyAnalysis } from './difficultySystem';
import { diagnoseConstraintData, diagnoseEvolutionStages, diagnoseSpecialCategories } from './diagnostics';

export interface GeneratedPuzzle {
  gridSize: '2x2' | '3x3' | '4x4';
  constraints: {
    rows: string[];
    columns: string[];
  };
  solution?: number[][]; // Optional pre-computed solution
  difficulty: DifficultyLevel;
  difficultyAnalysis?: PuzzleDifficultyAnalysis;
}

class PuzzleGeneratorService {
  private allPokemon: Pokemon[] = [];
  private initialized = false;
  private useSupabase = false;

  // Constraint pools for different categories
  private typeConstraints = [
    'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark',
    'Fighting', 'Poison', 'Ground', 'Flying', 'Bug', 'Rock', 'Ghost', 'Steel', 'Fairy', 'Normal'
  ];

  private generationConstraints = [
    'Gen 1', 'Gen 2', 'Gen 3', 'Gen 4', 'Gen 5', 'Gen 6', 'Gen 7', 'Gen 8', 'Gen 9'
  ];

  private regionConstraints = [
    'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'
  ];

  private evolutionConstraints = [
    'Basic', 'Middle', 'Final'
  ];

  private specialConstraints = [
    'Legendary', 'Mythical'
  ];

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    try {
      // Check if Supabase database is available
      const isSupabaseReady = await isDatabasePopulated();
      this.useSupabase = isSupabaseReady;
      
      if (this.useSupabase) {
        console.log('🚀 Using Supabase for puzzle generation with complete Pokemon database!');
        
        // Get all Pokemon from Supabase for maximum puzzle variety
        const supabaseResults = await getAllPokemon(); // Remove limit to get all 1072
        
        // Convert Supabase Pokemon to our Pokemon type
        this.allPokemon = supabaseResults.map(convertSupabasePokemonToPokemon);
        
        console.log(`⚡ Puzzle generator initialized with ${this.allPokemon.length} Pokemon from Supabase!`);
        
        // Diagnostics disabled for performance - can be manually enabled if needed
        // if (process.env.NODE_ENV === 'development') {
        //   console.log('🔍 Running constraint diagnostics...');
        //   setTimeout(() => {
        //     diagnoseConstraintData();
        //     diagnoseEvolutionStages(); 
        //     diagnoseSpecialCategories();
        //   }, 1000);
        // }
      } else {
        console.log('🔄 Supabase not available, cannot initialize puzzle generator');
        console.warn('⚠️ No Pokemon data available for puzzle generation');
        this.allPokemon = [];
      }
      
      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize puzzle generator:', error);
      // No fallback - require Supabase for consistency
      console.warn('⚠️ Puzzle generation requires Supabase to be available');
      this.allPokemon = [];
      this.initialized = true;
    }
  }



  async generateRandomPuzzle(
    gridSize: '2x2' | '3x3' | '4x4', 
    targetDifficulty: DifficultyLevel = 'medium',
    onAttempt?: (attempt: number) => void
  ): Promise<GeneratedPuzzle> {
    if (!this.initialized) {
      await this.initialize();
    }

    const dimension = parseInt(gridSize.charAt(0));
    let attempts = 0;
    const maxStrictAttempts = 30; // Doubled from 15 - Strict difficulty matching attempts
    const maxRelaxedAttempts = 50; // Doubled from 25 - Relaxed attempts (accept any valid puzzle)
    const maxTotalAttempts = 80; // Doubled from 40 - Absolute maximum before fallback

    // Phase 1: Try to match target difficulty exactly
    while (attempts < maxStrictAttempts) {
      attempts++;
      
      if (onAttempt) {
        onAttempt(attempts);
      }
      
      try {
        const constraints = this.generateConstraintsForDifficulty(dimension, targetDifficulty);
        const difficultyAnalysis = await DifficultyAnalyzer.analyzePuzzleDifficulty(
          constraints.rows,
          constraints.columns, 
          this.allPokemon
        );

        const puzzle: GeneratedPuzzle = {
          gridSize,
          constraints,
          difficulty: targetDifficulty,
          difficultyAnalysis
        };

        const isValid = await this.quickValidatePuzzle(puzzle);
        const meetsTargetDifficulty = DifficultyAnalyzer.isPuzzleSuitableForDifficulty(
          difficultyAnalysis, 
          targetDifficulty
        );
        
        if (isValid && meetsTargetDifficulty) {
          console.log(`Generated valid ${targetDifficulty} puzzle in ${attempts} attempts`);
          return puzzle;
        }
      } catch (error) {
        console.warn(`Puzzle generation attempt ${attempts} failed:`, error);
      }
    }

    // Phase 2: Relax difficulty requirements, just get any valid puzzle
    console.log(`Relaxing difficulty requirements after ${attempts} attempts...`);
    
    while (attempts < maxRelaxedAttempts) {
      attempts++;
      
      if (onAttempt) {
        onAttempt(attempts);
      }
      
      try {
        const constraints = this.generateConstraintsForDifficulty(dimension, targetDifficulty);
        const difficultyAnalysis = await DifficultyAnalyzer.analyzePuzzleDifficulty(
          constraints.rows,
          constraints.columns, 
          this.allPokemon
        );

        const puzzle: GeneratedPuzzle = {
          gridSize,
          constraints,
          difficulty: targetDifficulty,
          difficultyAnalysis
        };

        const isValid = await this.quickValidatePuzzle(puzzle);
        
        if (isValid) {
          console.log(`Generated valid puzzle in ${attempts} attempts (relaxed difficulty)`);
          return puzzle;
        }
      } catch (error) {
        console.warn(`Puzzle generation attempt ${attempts} failed:`, error);
      }
    }

    // Phase 3: Try easier constraints if target difficulty is too restrictive
    console.log(`Trying easier constraints after ${attempts} attempts...`);
    
    // Get fallback difficulty order: hard -> medium -> easy
    const fallbackDifficulties: DifficultyLevel[] = [];
    if (targetDifficulty === 'hard') {
      fallbackDifficulties.push('medium', 'easy');
    } else if (targetDifficulty === 'medium') {
      fallbackDifficulties.push('easy');
    }
    // If easy difficulty fails, we'll just skip to guaranteed fallback
    
    for (const fallbackDifficulty of fallbackDifficulties) {
      console.log(`Trying ${fallbackDifficulty} constraints...`);
      
      while (attempts < maxTotalAttempts) {
        attempts++;
        
        if (onAttempt) {
          onAttempt(attempts);
        }
        
        try {
          const constraints = this.generateConstraintsForDifficulty(dimension, fallbackDifficulty);
          const difficultyAnalysis = await DifficultyAnalyzer.analyzePuzzleDifficulty(
            constraints.rows,
            constraints.columns, 
            this.allPokemon
          );

          const puzzle: GeneratedPuzzle = {
            gridSize,
            constraints,
            difficulty: targetDifficulty, // Keep original target difficulty label
            difficultyAnalysis
          };

          const isValid = await this.quickValidatePuzzle(puzzle);
          
          if (isValid) {
            console.log(`Generated valid puzzle in ${attempts} attempts (using ${fallbackDifficulty} constraints)`);
            return puzzle;
          }
        } catch (error) {
          console.warn(`Puzzle generation attempt ${attempts} failed:`, error);
        }
        
        // Don't exhaust all attempts on one fallback difficulty
        if (attempts >= maxTotalAttempts * 0.8) break;
      }
    }

    // Absolute last resort: fallback puzzle
    console.warn('All generation attempts failed, using guaranteed fallback puzzle');
    return this.getFallbackPuzzle(gridSize, targetDifficulty);
  }

  private async quickValidatePuzzle(puzzle: GeneratedPuzzle): Promise<boolean> {
    const dimension = parseInt(puzzle.gridSize.charAt(0));
    
    // Check if we have enough Pokemon for a unique solution
    if (this.allPokemon.length < dimension * dimension) {
      return false;
    }

    // Quick check: ensure each cell has at least one valid Pokemon
    for (let row = 0; row < dimension; row++) {
      for (let col = 0; col < dimension; col++) {
        const rowConstraintStr = puzzle.constraints.rows[row];
        const colConstraintStr = puzzle.constraints.columns[col];
        const rowConstraint = ConstraintEngine.stringToConstraint(rowConstraintStr);
        const colConstraint = ConstraintEngine.stringToConstraint(colConstraintStr);
        
        const validPokemon = this.allPokemon.filter(pokemon => {
          const rowValid = ConstraintEngine.validateConstraint(pokemon, rowConstraint);
          const colValid = ConstraintEngine.validateConstraint(pokemon, colConstraint);
          return rowValid && colValid;
        });

        // Debug first few Pokemon to see data structure
        if (row === 0 && col === 0 && validPokemon.length === 0) {
          console.log('Sample Pokemon data for debugging:', this.allPokemon.slice(0, 3));
          console.log('Total Pokemon in sample:', this.allPokemon.length);
          console.log('Looking for constraint combo:', rowConstraintStr, '+', colConstraintStr);
          
          // Show specific Pokemon that match each constraint individually
          const rowMatches = this.allPokemon.filter(p => ConstraintEngine.validateConstraint(p, rowConstraint));
          const colMatches = this.allPokemon.filter(p => ConstraintEngine.validateConstraint(p, colConstraint));
          console.log(`Pokemon matching "${rowConstraintStr}":`, rowMatches.length, rowMatches.slice(0, 3).map(p => p.name));
          console.log(`Pokemon matching "${colConstraintStr}":`, colMatches.length, colMatches.slice(0, 3).map(p => p.name));
        }

        // If no valid Pokemon found for this cell, puzzle is invalid
        if (validPokemon.length === 0) {
          console.log(`❌ No valid Pokemon for cell [${row},${col}] with constraints:`, 
            `"${rowConstraintStr}" + "${colConstraintStr}"`);
          console.log('Row constraint parsed:', rowConstraint);
          console.log('Col constraint parsed:', colConstraint);
          return false;
        }
        // Success case - only log when debugging
        // console.log(`✅ Cell [${row},${col}]: ${validPokemon.length} valid Pokemon for "${rowConstraintStr}" + "${colConstraintStr}"`);
      }
    }

    return true;
  }

  private generateConstraintsForDifficulty(dimension: number, difficulty: DifficultyLevel): { rows: string[], columns: string[] } {
    // Get available constraints for the target difficulty
    const availableConstraints = DifficultyAnalyzer.getConstraintsForDifficulty(difficulty);
    
    if (availableConstraints.length < dimension * 2) {
      console.warn(`Not enough constraints for ${difficulty} difficulty, falling back to all constraints`);
      return this.generateRandomConstraints(dimension);
    }

    // Shuffle and select constraints
    const shuffled = [...availableConstraints].sort(() => Math.random() - 0.5);
    
    return {
      rows: shuffled.slice(0, dimension),
      columns: shuffled.slice(dimension, dimension * 2),
    };
  }

  private generateRandomConstraints(dimension: number): { rows: string[], columns: string[] } {
    const rows: string[] = [];
    const columns: string[] = [];
    
    // Use ALL 18 Pokemon types and comprehensive constraints
    const constraintPools = {
      types: ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'],
      generations: ['Gen 1', 'Gen 2', 'Gen 3', 'Gen 4', 'Gen 5', 'Gen 6', 'Gen 7', 'Gen 8', 'Gen 9'],
      regions: ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'],
      evolution: ['Basic', 'Second', 'Final'],
      special: ['Legendary', 'Mythical'],
      mechanics: ['Two Types', 'Single Type']
    };

    // Now with 1010 Pokemon, we can use full variety!
    const result = this.generateFullyMixedConstraints(dimension, constraintPools);

    console.log('Generated FULL VARIETY constraints:', result);
    return result;
  }

  private generateMixedConstraints(dimension: number, pool1: string[], pool2: string[]): { rows: string[], columns: string[] } {
    const rows: string[] = [];
    const columns: string[] = [];
    
    const shuffled1 = [...pool1].sort(() => Math.random() - 0.5);
    const shuffled2 = [...pool2].sort(() => Math.random() - 0.5);
    
    for (let i = 0; i < dimension; i++) {
      rows.push(shuffled1[i % shuffled1.length]);
      columns.push(shuffled2[i % shuffled2.length]);
    }
    
    return { rows, columns };
  }

  private generateSafeVariedConstraints(dimension: number, pools: any): { rows: string[], columns: string[] } {
    const rows: string[] = [];
    const columns: string[] = [];
    
    // SAFE strategy: Use only types for rows and generations for columns to start
    // This is the simplest working combination we know works
    const rowOptions = pools.types;        // Fire, Water, Grass, Electric, Psychic, Flying
    const columnOptions = pools.generations; // Gen 1, Gen 2, Gen 3
    
    const shuffledRows = [...rowOptions].sort(() => Math.random() - 0.5);
    const shuffledColumns = [...columnOptions].sort(() => Math.random() - 0.5);
    
    for (let i = 0; i < dimension; i++) {
      rows.push(shuffledRows[i % shuffledRows.length]);
      columns.push(shuffledColumns[i % shuffledColumns.length]);
    }
    
    console.log('Safe variety constraints - Rows (types):', rows, 'Columns (gens):', columns);
    return { rows, columns };
  }

  private generateFullyMixedConstraints(dimension: number, pools: any): { rows: string[], columns: string[] } {
    const rows: string[] = [];
    const columns: string[] = [];
    
    // Full variety generation with smart conflict detection
    const allConstraints = [
      ...pools.types,
      ...pools.generations,
      ...pools.regions,
      ...pools.evolution,
      ...pools.special,
      ...pools.mechanics
    ];
    
    // Generate random combinations and validate
    let attempts = 0;
    const maxAttempts = 20;
    
    while (attempts < maxAttempts) {
      rows.length = 0;
      columns.length = 0;
      
      // Randomly fill rows and columns
      const shuffledConstraints = [...allConstraints].sort(() => Math.random() - 0.5);
      
      for (let i = 0; i < dimension; i++) {
        rows.push(shuffledConstraints[i % shuffledConstraints.length]);
        columns.push(shuffledConstraints[(i + dimension) % shuffledConstraints.length]);
      }
      
      // Check for conflicts
      if (this.hasConflictingConstraints(rows, columns)) {
        attempts++;
        // console.log(`Attempt ${attempts}: Conflict detected, retrying...`);
        continue;
      }
      
      break;
    }
    
    // Fallback to safe generation if all attempts failed
    if (attempts >= maxAttempts) {
      console.log('Using safe fallback generation due to repeated conflicts');
      return this.generateSafeVariedConstraints(dimension, pools);
    }
    
    console.log('Full variety constraints - Rows:', rows, 'Columns:', columns);
    return { rows, columns };
  }
  
  public hasConflictingConstraints(rows: string[], columns: string[]): boolean {
    // Check for impossible combinations
    
    // Region-Generation mapping for impossible combinations
    const regionGenMap: { [key: string]: string } = {
      'Kanto': 'Gen 1',
      'Johto': 'Gen 2', 
      'Hoenn': 'Gen 3',
      'Sinnoh': 'Gen 4',
      'Unova': 'Gen 5',
      'Kalos': 'Gen 6',
      'Alola': 'Gen 7',
      'Galar': 'Gen 8',
      'Paldea': 'Gen 9',
      'Hisui': 'Gen 4' // Hisui is also Gen 4 (Legends Arceus)
    };
    
    const allRegions = Object.keys(regionGenMap);
    const allGenerations = Object.values(regionGenMap);
    
    // Get constraints by type
    const rowGenerations = rows.filter(r => r.startsWith('Gen '));
    const colGenerations = columns.filter(c => c.startsWith('Gen '));
    const rowRegions = rows.filter(r => allRegions.includes(r));
    const colRegions = columns.filter(c => allRegions.includes(c));
    
    // 1. Generation conflicts: Can't have generations in both rows AND columns
    if (rowGenerations.length > 0 && colGenerations.length > 0) {
      // console.log('❌ Conflict: Generations in both rows and columns');
      return true;
    }
    
    // 2. Region conflicts: Can't have regions in both rows AND columns  
    if (rowRegions.length > 0 && colRegions.length > 0) {
      // console.log('❌ Conflict: Regions in both rows and columns');
      return true;
    }
    
    // 3. Region-Generation conflicts: NEVER allow regions with generations (always redundant)
    if ((rowRegions.length > 0 && colGenerations.length > 0) || 
        (rowGenerations.length > 0 && colRegions.length > 0)) {
      // console.log('❌ Conflict: Regions vs Generations (redundant/boring)');
      return true;
    }
    

    // 4. Evolution stage conflicts: All evolution stages are mutually exclusive
    const rowEvolutions = rows.filter(r => ['Basic', 'First', 'Second', 'Final'].includes(r));
    const colEvolutions = columns.filter(c => ['Basic', 'First', 'Second', 'Final'].includes(c));
    
    if (rowEvolutions.length > 0 && colEvolutions.length > 0) {
      // Any Pokemon can only have ONE evolution stage, so any two different stages conflict
      const allEvolutions = [...rowEvolutions, ...colEvolutions];
      const uniqueEvolutions = Array.from(new Set(allEvolutions));
      
      if (uniqueEvolutions.length > 1) {
        // console.log('❌ Conflict: Multiple evolution stages (Pokemon can only be one stage)');
        return true;
      }
    }
    
    // 5. Special category conflicts that are mutually exclusive
    const mutuallyExclusive = [
      ['Legendary', 'Mythical'], // A Pokemon can't be both Legendary and Mythical
      ['Baby', 'Legendary'],     // Baby Pokemon can't be Legendary
      ['Baby', 'Mythical'],      // Baby Pokemon can't be Mythical
      ['Baby', 'Basic'],         // Baby Pokemon evolve past Basic stage
      ['Ultra-Beast', 'Legendary'], // Ultra-Beasts aren't Legendary
      ['Ultra-Beast', 'Mythical']   // Ultra-Beasts aren't Mythical
      // Note: Ultra-Beast + Final IS allowed (Naganadel), Ultra-Beast + First IS allowed (Poipole)
    ];
    
    const allConstraints = [...rows, ...columns];
    for (const [cat1, cat2] of mutuallyExclusive) {
      if (allConstraints.includes(cat1) && allConstraints.includes(cat2)) {
        // console.log(`❌ Mutually exclusive: ${cat1} + ${cat2}`);
        return true;
      }
    }
    
    // console.log('✅ No conflicts detected');
    return false;
  }

  private calculateDifficulty(constraints: { rows: string[], columns: string[] }, dimension: number): 'easy' | 'medium' | 'hard' {
    let difficultyScore = 0;

    // More grid cells = harder
    difficultyScore += dimension * dimension;

    // Count rare constraint types
    const allDifficultyConstraints = [...constraints.rows, ...constraints.columns];
    
    const rareConstraints = allDifficultyConstraints.filter(c => 
      this.specialConstraints.includes(c) || 
      this.evolutionConstraints.includes(c)
    );

    difficultyScore += rareConstraints.length * 2;

    // Type constraints are generally easier
    const typeConstraintCount = allDifficultyConstraints.filter(c => this.typeConstraints.includes(c)).length;
    difficultyScore -= typeConstraintCount * 0.5;

    if (difficultyScore <= 6) return 'easy';
    if (difficultyScore <= 12) return 'medium';
    return 'hard';
  }

  private getFallbackPuzzle(gridSize: '2x2' | '3x3' | '4x4', difficulty: DifficultyLevel = 'medium'): GeneratedPuzzle {
    console.log('Using optimized fallback puzzle for', gridSize);
    
    // Fast, proven constraint combinations
    const knownGoodPuzzles = {
      '2x2': {
        rows: ['Fire', 'Water'],
        columns: ['Gen 1', 'Gen 2']
      },
      '3x3': {
        rows: ['Fire', 'Water', 'Grass'], 
        columns: ['Gen 1', 'Gen 2', 'Gen 3']
      },
      '4x4': {
        rows: ['Fire', 'Water', 'Grass', 'Electric'],
        columns: ['Gen 1', 'Gen 2', 'Gen 3', 'Gen 4']
      }
    };

    return {
      gridSize,
      constraints: knownGoodPuzzles[gridSize],
      difficulty: difficulty,
    };
  }

  // Generate a daily puzzle (deterministic based on date)
  async generateDailyPuzzle(date: Date, gridSize: '2x2' | '3x3' | '4x4'): Promise<GeneratedPuzzle> {
    // Use date as seed for deterministic generation
    const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
    
    // Simple seeded random number generator
    let seedValue = seed;
    const seededRandom = () => {
      seedValue = (seedValue * 9301 + 49297) % 233280;
      return seedValue / 233280;
    };

    // Generate deterministic constraints using seeded random
    const dimension = parseInt(gridSize.charAt(0));
    const allConstraints = [
      ...this.typeConstraints,
      ...this.generationConstraints.slice(0, 5),
      ...this.regionConstraints.slice(0, 5),
    ];

    // Shuffle with seeded random
    const shuffled = [...allConstraints].sort(() => seededRandom() - 0.5);

    const rows = shuffled.slice(0, dimension);
    const columns = shuffled.slice(dimension, dimension * 2);

    const puzzle: GeneratedPuzzle = {
      gridSize,
      constraints: { rows, columns },
      difficulty: this.calculateDifficulty({ rows, columns }, dimension),
    };

    // Validate solvability
    try {
      const puzzleForValidation = this.convertToPuzzleFormat(puzzle);
      const validator = new PuzzleValidator();
      const validationResult = await validator.validatePuzzle(puzzleForValidation);
      if (validationResult.isValid && validationResult.hasSolution) {
        return puzzle;
      }
    } catch (error) {
      console.warn('Daily puzzle validation failed, using fallback:', error);
    }

    return this.getFallbackPuzzle(gridSize, 'medium');
  }

  private convertToPuzzleFormat(puzzle: GeneratedPuzzle): Puzzle {
    // Convert string constraints to Constraint objects
    const rowConstraints = puzzle.constraints.rows.map(c => ConstraintEngine.stringToConstraint(c));
    const columnConstraints = puzzle.constraints.columns.map(c => ConstraintEngine.stringToConstraint(c));

    return {
      id: `generated-${Date.now()}`,
      date: new Date(),
      grid_size: puzzle.gridSize,
      constraints: {
        rows: rowConstraints,
        columns: columnConstraints,
      },
      solution: [[]], // Placeholder
      created_by: 'system',
      is_daily: false,
      validation_status: 'pending'
    };
  }

  /**
   * Get all Pokemon data for use in other components (like hints)
   */
  public getAllPokemon(): Pokemon[] {
    return [...this.allPokemon]; // Return a copy to prevent external modification
  }
}

export const puzzleGenerator = new PuzzleGeneratorService();

// Export the generateRandomPuzzle function for external use
export function generateRandomPuzzle(
  gridSize: '2x2' | '3x3' | '4x4',
  difficulty: 'easy' | 'medium' | 'hard' = 'medium'
) {
  return puzzleGenerator.generateRandomPuzzle(gridSize, difficulty);
}

// Export conflict detection for testing
export function hasConflictingConstraints(rows: string[], columns: string[]): boolean {
  return puzzleGenerator.hasConflictingConstraints(rows, columns);
}