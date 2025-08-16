import { Pokemon } from '@/types';
import { ConstraintEngine } from './constraints';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface ConstraintTiers {
  easy: string[];
  medium: string[];
  hard: string[];
}

export interface CellDifficulty {
  rowConstraint: string;
  colConstraint: string;
  pokemonCount: number;
  difficulty: number;
}

export interface PuzzleDifficultyAnalysis {
  overallDifficulty: DifficultyLevel;
  averageCellDifficulty: number;
  cellAnalyses: CellDifficulty[];
  totalPossibleSolutions: number;
}

/**
 * Constraint difficulty tiers
 */
export const CONSTRAINT_TIERS: ConstraintTiers = {
  // Easy: Types and evolution stages only
  easy: [
    // All Types
    'Fire', 'Water', 'Grass', 'Electric', 'Normal', 'Flying', 'Psychic', 'Fighting',
    'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Ice', 'Dragon', 'Dark', 'Fairy',
    // Evolution Stages
    'Basic', 'First', 'Second', 'Final'
  ],
  
  // Medium: Types, evolution stages, regions, generations, and common special categories
  medium: [
    // All Types
    'Fire', 'Water', 'Grass', 'Electric', 'Normal', 'Flying', 'Psychic', 'Fighting',
    'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Ice', 'Dragon', 'Dark', 'Fairy',
    // Evolution Stages
    'Basic', 'First', 'Second', 'Final',
    // All Regions
    'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea', 'Hisui',
    // All Generations
    'Gen 1', 'Gen 2', 'Gen 3', 'Gen 4', 'Gen 5', 'Gen 6', 'Gen 7', 'Gen 8', 'Gen 9',
    // Common Special Categories
    'Legendary', 'Mythical'
  ],
  
  // Hard: Everything including rare special categories
  hard: [
    // All Types
    'Fire', 'Water', 'Grass', 'Electric', 'Normal', 'Flying', 'Psychic', 'Fighting',
    'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Ice', 'Dragon', 'Dark', 'Fairy',
    // Evolution Stages
    'Basic', 'First', 'Second', 'Final',
    // All Regions
    'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea', 'Hisui',
    // All Generations
    'Gen 1', 'Gen 2', 'Gen 3', 'Gen 4', 'Gen 5', 'Gen 6', 'Gen 7', 'Gen 8', 'Gen 9',
    // Common Special Categories
    'Legendary', 'Mythical',
    // Hard Special Categories
    'Baby', 'Fossil', 'Pseudo-Legendary', 'Starter', 'Ultra-Beast'
  ]
};

export class DifficultyAnalyzer {
  /**
   * Get available constraints for a difficulty level
   */
  static getConstraintsForDifficulty(difficulty: DifficultyLevel): string[] {
    return CONSTRAINT_TIERS[difficulty];
  }



  /**
   * Check if a constraint is allowed for a difficulty level
   */
  static isConstraintAllowedForDifficulty(constraint: string, difficulty: DifficultyLevel): boolean {
    return CONSTRAINT_TIERS[difficulty].includes(constraint);
  }

  /**
   * Analyze how many Pokemon satisfy both row and column constraints
   */
  static async analyzeCellDifficulty(
    rowConstraint: string, 
    colConstraint: string, 
    allPokemon: Pokemon[]
  ): Promise<CellDifficulty> {
    // Count Pokemon that satisfy both constraints
    const satisfyingPokemon = allPokemon.filter(pokemon => {
      const rowSatisfied = this.satisfiesConstraint(pokemon, rowConstraint);
      const colSatisfied = this.satisfiesConstraint(pokemon, colConstraint);
      return rowSatisfied && colSatisfied;
    });

    const pokemonCount = satisfyingPokemon.length;
    
    // Convert count to difficulty score (lower count = higher difficulty)
    let difficulty: number;
    if (pokemonCount >= 20) difficulty = 1;      // Very Easy
    else if (pokemonCount >= 15) difficulty = 2; // Easy  
    else if (pokemonCount >= 10) difficulty = 3; // Medium
    else if (pokemonCount >= 5) difficulty = 4;  // Hard
    else if (pokemonCount >= 3) difficulty = 5;  // Very Hard
    else if (pokemonCount >= 1) difficulty = 6;  // Extreme
    else difficulty = 10; // Impossible

    return {
      rowConstraint,
      colConstraint,
      pokemonCount,
      difficulty
    };
  }

  /**
   * Analyze overall puzzle difficulty based on all cell intersections
   */
  static async analyzePuzzleDifficulty(
    rowConstraints: string[],
    colConstraints: string[],
    allPokemon: Pokemon[]
  ): Promise<PuzzleDifficultyAnalysis> {
    const cellAnalyses: CellDifficulty[] = [];
    let totalSolutions = 1;

    // Analyze each cell intersection
    for (const rowConstraint of rowConstraints) {
      for (const colConstraint of colConstraints) {
        const cellAnalysis = await this.analyzeCellDifficulty(
          rowConstraint, 
          colConstraint, 
          allPokemon
        );
        cellAnalyses.push(cellAnalysis);
        totalSolutions *= Math.max(1, cellAnalysis.pokemonCount);
      }
    }

    // Calculate average difficulty
    const averageCellDifficulty = cellAnalyses.reduce((sum, cell) => sum + cell.difficulty, 0) / cellAnalyses.length;

    // Determine overall difficulty level
    let overallDifficulty: DifficultyLevel;
    if (averageCellDifficulty <= 2.0) {
      overallDifficulty = 'easy';
    } else if (averageCellDifficulty <= 3.5) {
      overallDifficulty = 'medium';  
    } else {
      overallDifficulty = 'hard';
    }

    return {
      overallDifficulty,
      averageCellDifficulty,
      cellAnalyses,
      totalPossibleSolutions: totalSolutions
    };
  }

  /**
   * Check if a puzzle meets the target difficulty requirements
   */
  static isPuzzleSuitableForDifficulty(
    analysis: PuzzleDifficultyAnalysis, 
    targetDifficulty: DifficultyLevel
  ): boolean {
    // Allow some flexibility in difficulty matching
    switch (targetDifficulty) {
      case 'easy':
        return analysis.averageCellDifficulty <= 2.5 && 
               analysis.cellAnalyses.every(cell => cell.difficulty <= 4);
      case 'medium':
        return analysis.averageCellDifficulty >= 1.5 && 
               analysis.averageCellDifficulty <= 4.0;
      case 'hard':
        return analysis.averageCellDifficulty >= 2.5 || 
               analysis.cellAnalyses.some(cell => cell.difficulty >= 5);
    }
  }

  /**
   * Helper method to check if Pokemon satisfies a constraint
   */
  private static satisfiesConstraint(pokemon: Pokemon, constraint: string): boolean {
    // Use the existing ConstraintEngine for consistency
    const constraintObj = ConstraintEngine.stringToConstraint(constraint);
    return ConstraintEngine.validateConstraint(pokemon, constraintObj);
  }
}
