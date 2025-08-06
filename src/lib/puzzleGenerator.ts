import { Pokemon, Constraint, Puzzle } from '@/types';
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
      this.allPokemon = await pokeApiService.getRandomPokemon(150); // Reduced to prevent blocking main thread
      this.initialized = true;
      console.log(`Puzzle generator initialized with ${this.allPokemon.length} Pokemon`);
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
        if (await this.quickValidatePuzzle(puzzle)) {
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

        // If no valid Pokemon found for this cell, puzzle is invalid
        if (validPokemon.length === 0) {
          return false;
        }
      }
    }

    return true;
  }

  private generateRandomConstraints(dimension: number): { rows: string[], columns: string[] } {
    const rows: string[] = [];
    const columns: string[] = [];
    
    // Separate types and generations to avoid impossible combinations
    const types = ['Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Flying', 'Normal', 'Rock', 'Ground', 'Fighting', 'Bug', 'Ghost'];
    const generations = ['Gen 1', 'Gen 2', 'Gen 3', 'Gen 4', 'Gen 5'];
    
    // Strategy: Use types for ONE axis and generations for the OTHER axis
    // This prevents impossible combinations like "Gen 1" + "Gen 2"
    const useTypesForRows = Math.random() > 0.5;
    
    if (useTypesForRows) {
      // Rows = Types, Columns = Generations  
      const shuffledTypes = [...types].sort(() => Math.random() - 0.5);
      const shuffledGens = [...generations].sort(() => Math.random() - 0.5);
      
      for (let i = 0; i < dimension; i++) {
        rows.push(shuffledTypes[i % shuffledTypes.length]);
        columns.push(shuffledGens[i % shuffledGens.length]);
      }
    } else {
      // Rows = Generations, Columns = Types
      const shuffledGens = [...generations].sort(() => Math.random() - 0.5);
      const shuffledTypes = [...types].sort(() => Math.random() - 0.5);
      
      for (let i = 0; i < dimension; i++) {
        rows.push(shuffledGens[i % shuffledGens.length]);
        columns.push(shuffledTypes[i % shuffledTypes.length]);
      }
    }

    console.log('Generated constraints (type+generation combo):', { rows, columns });
    return { rows, columns };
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