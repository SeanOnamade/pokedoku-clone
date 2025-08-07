import { Pokemon, Constraint, Puzzle } from '@/types';
import { getAllPokemon, getPokemonByConstraints, isDatabasePopulated } from '@/lib/supabase';
import { ConstraintEngine } from './constraints';
import { PuzzleValidator } from './puzzleValidator';
import { pokeApiService } from './pokeapi';

export interface GeneratedPuzzle {
  gridSize: '2x2' | '3x3' | '4x4';
  constraints: {
    rows: string[];
    columns: string[];
  };
  solution?: number[][]; // Optional pre-computed solution
  difficulty: 'easy' | 'medium' | 'hard';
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
        const supabaseResults = await getAllPokemon(1015);
        
        // Convert Supabase Pokemon to our Pokemon type
        this.allPokemon = supabaseResults.map(sp => ({
          id: sp.pokedex_number,
          name: sp.name,
          types: sp.types,
          generation: sp.generation,
          region: sp.region,
          height: sp.height || 0,
          weight: sp.weight || 0,
          stats: sp.base_stats ? {
            hp: sp.base_stats.hp,
            attack: sp.base_stats.attack,
            defense: sp.base_stats.defense,
            special_attack: sp.base_stats.special_attack,
            special_defense: sp.base_stats.special_defense,
            speed: sp.base_stats.speed
          } : {
            hp: 0, attack: 0, defense: 0, special_attack: 0, special_defense: 0, speed: 0
          },
          evolution_chain_id: 0,
          evolution_stage: 1,
          abilities: sp.abilities || [],
          hidden_ability: '',
          sprite_url: sp.sprite_url || '',
          color: 'unknown',
          is_legendary: sp.is_legendary,
          is_mythical: sp.is_mythical
        }));
        
        console.log(`⚡ Puzzle generator initialized with ${this.allPokemon.length} Pokemon from Supabase!`);
      } else {
        console.log('🔄 Falling back to PokeAPI for puzzle generation...');
        this.allPokemon = await pokeApiService.getRandomPokemon(500); // Balanced: comprehensive coverage without timeouts
        console.log(`🌐 Puzzle generator initialized with ${this.allPokemon.length} Pokemon from PokeAPI`);
      }
      
      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize puzzle generator:', error);
      // Use a smaller fallback for demo
      this.allPokemon = await this.generateFallbackPokemon();
      this.initialized = true;
    }
  }

  private async generateFallbackPokemon(): Promise<Pokemon[]> {
    // Generate some Pokemon for demo if PokeAPI fails
    try {
      return await pokeApiService.getRandomPokemon(50);
    } catch (error) {
      console.warn('Fallback Pokemon generation failed:', error);
      return [];
    }
  }

  async generateRandomPuzzle(gridSize: '2x2' | '3x3' | '4x4', onAttempt?: (attempt: number) => void): Promise<GeneratedPuzzle> {
    if (!this.initialized) {
      await this.initialize();
    }

    const dimension = parseInt(gridSize.charAt(0));
    let attempts = 0;
    const maxAttempts = 8; // Significantly reduced attempts for faster generation

    while (attempts < maxAttempts) {
      attempts++;
      
      // Report attempt progress to UI
      if (onAttempt) {
        onAttempt(attempts);
      }
      
      try {
        const constraints = this.generateRandomConstraints(dimension);
        const puzzle: GeneratedPuzzle = {
          gridSize,
          constraints,
          difficulty: this.calculateDifficulty(constraints, dimension),
        };

        // Quick validation - check if each cell has at least one valid Pokemon
        const isValid = await this.quickValidatePuzzle(puzzle);
        // console.log(`Attempt ${attempts} validation result:`, isValid, 'for constraints:', puzzle.constraints);
        if (isValid) {
          console.log(`Generated valid puzzle in ${attempts} attempts`);
          return puzzle;
        }
      } catch (error) {
        console.warn(`Puzzle generation attempt ${attempts} failed:`, error);
      }
    }

    // Fallback to a known working puzzle
    console.warn('Max attempts reached, using fallback puzzle');
    return this.getFallbackPuzzle(gridSize);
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
  
  private hasConflictingConstraints(rows: string[], columns: string[]): boolean {
    // Check for impossible combinations
    
    // 1. Generation conflicts: Can't have generations in both rows AND columns
    const rowGenerations = rows.filter(r => r.startsWith('Gen '));
    const colGenerations = columns.filter(c => c.startsWith('Gen '));
    
    if (rowGenerations.length > 0 && colGenerations.length > 0) {
      // console.log('❌ Conflict: Generations in both rows and columns');
      return true;
    }
    
    // 2. Region-Generation conflicts: Can't have regions vs generations (mostly redundant)
    const rowRegions = rows.filter(r => ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'].includes(r));
    const colRegions = columns.filter(c => ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'].includes(c));
    
    if ((rowRegions.length > 0 && colGenerations.length > 0) || 
        (rowGenerations.length > 0 && colRegions.length > 0)) {
      // console.log('❌ Conflict: Regions vs Generations (redundant)');
      return true;
    }
    
    // 3. Region conflicts: Can't have regions in both rows AND columns  
    if (rowRegions.length > 0 && colRegions.length > 0) {
      // console.log('❌ Conflict: Regions in both rows and columns');
      return true;
    }
    
    // console.log('✅ No conflicts detected');
    return false;
  }

  private calculateDifficulty(constraints: { rows: string[], columns: string[] }, dimension: number): 'easy' | 'medium' | 'hard' {
    let difficultyScore = 0;

    // More grid cells = harder
    difficultyScore += dimension * dimension;

    // Count rare constraint types
    const allConstraints = [...constraints.rows, ...constraints.columns];
    
    const rareConstraints = allConstraints.filter(c => 
      this.specialConstraints.includes(c) || 
      this.evolutionConstraints.includes(c)
    );

    difficultyScore += rareConstraints.length * 2;

    // Type constraints are generally easier
    const typeConstraintCount = allConstraints.filter(c => this.typeConstraints.includes(c)).length;
    difficultyScore -= typeConstraintCount * 0.5;

    if (difficultyScore <= 6) return 'easy';
    if (difficultyScore <= 12) return 'medium';
    return 'hard';
  }

  private getFallbackPuzzle(gridSize: '2x2' | '3x3' | '4x4'): GeneratedPuzzle {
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
      difficulty: 'easy',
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

    return this.getFallbackPuzzle(gridSize);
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
}

export const puzzleGenerator = new PuzzleGeneratorService();