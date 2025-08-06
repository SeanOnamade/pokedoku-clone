import { Pokemon, Constraint, Puzzle } from '@/types';
import { ConstraintEngine } from './constraints';
import { pokeApiService } from './pokeapi';

export interface PuzzleValidationResult {
  isValid: boolean;
  hasSolution: boolean;
  possibleSolutions: number;
  errors: string[];
}

export class PuzzleValidator {
  private pokemon: Pokemon[] = [];
  private maxPokemonToCheck = 500; // Limit for performance

  constructor(pokemonList?: Pokemon[]) {
    this.pokemon = pokemonList || [];
  }

  /**
   * Validates if a puzzle has at least one valid solution
   */
  async validatePuzzle(puzzle: Puzzle): Promise<PuzzleValidationResult> {
    const errors: string[] = [];
    const gridSize = parseInt(puzzle.grid_size.charAt(0));

    try {
      // Load Pokemon data if not provided
      if (this.pokemon.length === 0) {
        await this.loadPokemonData();
      }

      // Check if each cell has at least one valid Pokemon
      const cellValidation = await this.validateCellConstraints(
        puzzle.constraints.rows,
        puzzle.constraints.columns,
        gridSize
      );

      if (!cellValidation.isValid) {
        errors.push(...cellValidation.errors);
        return {
          isValid: false,
          hasSolution: false,
          possibleSolutions: 0,
          errors
        };
      }

      // Use backtracking to find if a complete solution exists
      const solutionResult = await this.findSolution(
        puzzle.constraints.rows,
        puzzle.constraints.columns,
        gridSize
      );

      return {
        isValid: cellValidation.isValid,
        hasSolution: solutionResult.found,
        possibleSolutions: solutionResult.count,
        errors
      };

    } catch (error) {
      errors.push(`Validation error: ${error}`);
      return {
        isValid: false,
        hasSolution: false,
        possibleSolutions: 0,
        errors
      };
    }
  }

  /**
   * Validates that each cell in the grid has at least one valid Pokemon
   */
  private async validateCellConstraints(
    rowConstraints: Constraint[],
    colConstraints: Constraint[],
    gridSize: number
  ): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const validPokemon = this.findValidPokemonForCell(
          rowConstraints[row],
          colConstraints[col]
        );

        if (validPokemon.length === 0) {
          errors.push(
            `Cell [${row}, ${col}] has no valid Pokemon for constraints: ` +
            `${this.constraintToString(rowConstraints[row])} + ${this.constraintToString(colConstraints[col])}`
          );
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Uses backtracking algorithm to find if a complete solution exists
   */
  private async findSolution(
    rowConstraints: Constraint[],
    colConstraints: Constraint[],
    gridSize: number
  ): Promise<{ found: boolean; count: number }> {
    const grid: (Pokemon | null)[][] = Array(gridSize).fill(null)
      .map(() => Array(gridSize).fill(null));
    const usedPokemon = new Set<number>();

    const result = this.backtrack(
      grid,
      usedPokemon,
      rowConstraints,
      colConstraints,
      0,
      0,
      gridSize
    );

    return {
      found: result > 0,
      count: result
    };
  }

  /**
   * Backtracking algorithm implementation
   */
  private backtrack(
    grid: (Pokemon | null)[][],
    usedPokemon: Set<number>,
    rowConstraints: Constraint[],
    colConstraints: Constraint[],
    row: number,
    col: number,
    gridSize: number,
    maxSolutions: number = 1
  ): number {
    // If we've filled all cells, we found a solution
    if (row === gridSize) {
      return 1;
    }

    // Calculate next cell position
    const nextRow = col === gridSize - 1 ? row + 1 : row;
    const nextCol = col === gridSize - 1 ? 0 : col + 1;

    // Find valid Pokemon for current cell
    const validPokemon = this.findValidPokemonForCell(
      rowConstraints[row],
      colConstraints[col]
    ).filter(pokemon => !usedPokemon.has(pokemon.id));

    let solutionCount = 0;

    for (const pokemon of validPokemon) {
      // Place Pokemon in current cell
      grid[row][col] = pokemon;
      usedPokemon.add(pokemon.id);

      // Recursively try to fill remaining cells
      const solutions = this.backtrack(
        grid,
        usedPokemon,
        rowConstraints,
        colConstraints,
        nextRow,
        nextCol,
        gridSize,
        maxSolutions - solutionCount
      );

      solutionCount += solutions;

      // If we found enough solutions, we can stop
      if (solutionCount >= maxSolutions) {
        // Clean up before returning
        grid[row][col] = null;
        usedPokemon.delete(pokemon.id);
        return solutionCount;
      }

      // Backtrack
      grid[row][col] = null;
      usedPokemon.delete(pokemon.id);
    }

    return solutionCount;
  }

  /**
   * Finds all Pokemon that satisfy both row and column constraints for a cell
   */
  private findValidPokemonForCell(
    rowConstraint: Constraint,
    colConstraint: Constraint
  ): Pokemon[] {
    return this.pokemon.filter(pokemon => {
      return ConstraintEngine.validateConstraint(pokemon, rowConstraint) &&
             ConstraintEngine.validateConstraint(pokemon, colConstraint);
    });
  }

  /**
   * Loads Pokemon data for validation
   */
  private async loadPokemonData(): Promise<void> {
    try {
      // In a real implementation, this would load from cache or database
      // For now, we'll simulate with some basic Pokemon data
      const pokemonIds = Array.from({ length: this.maxPokemonToCheck }, (_, i) => i + 1);
      const pokemonPromises = pokemonIds.slice(0, 151).map(id => // Start with gen 1
        pokeApiService.fetchPokemon(id).catch(() => null)
      );

      const results = await Promise.all(pokemonPromises);
      this.pokemon = results.filter((p): p is Pokemon => p !== null);
    } catch (error) {
      console.error('Failed to load Pokemon data for validation:', error);
      throw new Error('Could not load Pokemon data for puzzle validation');
    }
  }

  /**
   * Converts constraint object to readable string
   */
  private constraintToString(constraint: Constraint): string {
    return `${constraint.type}:${constraint.value}`;
  }

  /**
   * Quick validation for constraint combinations
   */
  static async quickValidateConstraints(
    rowConstraints: string[],
    colConstraints: string[]
  ): Promise<boolean> {
    // Basic validation - check if constraint combinations are theoretically possible
    const validator = new PuzzleValidator();
    
    try {
      await validator.loadPokemonData();
      
      const gridSize = Math.max(rowConstraints.length, colConstraints.length);
      const rowConstraintObjects = rowConstraints.map(c => ConstraintEngine.stringToConstraint(c));
      const colConstraintObjects = colConstraints.map(c => ConstraintEngine.stringToConstraint(c));

      for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
          const validPokemon = validator.findValidPokemonForCell(
            rowConstraintObjects[row],
            colConstraintObjects[col]
          );
          
          if (validPokemon.length === 0) {
            return false;
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Quick validation failed:', error);
      return false;
    }
  }

  /**
   * Generate a random valid puzzle
   */
  static async generateValidPuzzle(
    gridSize: '2x2' | '3x3' | '4x4'
  ): Promise<{ 
    rowConstraints: string[], 
    colConstraints: string[],
    isValid: boolean 
  }> {
    const size = parseInt(gridSize.charAt(0));
    
    // Define pools of constraints
    const typeConstraints = ['Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Flying', 'Ground', 'Rock'];
    const regionConstraints = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh'];
    const generationConstraints = ['1', '2', '3', '4'];

    // Randomly select constraints
    const shuffleArray = <T>(array: T[]): T[] => {
      const shuffled = [...array];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    };

    const rowConstraints = shuffleArray(typeConstraints).slice(0, size);
    const colConstraints = shuffleArray(regionConstraints).slice(0, size);

    // Quick validation
    const isValid = await this.quickValidateConstraints(rowConstraints, colConstraints);

    return {
      rowConstraints,
      colConstraints,
      isValid
    };
  }
}