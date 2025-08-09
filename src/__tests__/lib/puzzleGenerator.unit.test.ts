/**
 * Puzzle Generator Unit Tests
 * 
 * Tests puzzle generation logic without database dependencies
 */

import { describe, it, expect } from '@jest/globals';
import { hasConflictingConstraints } from '@/lib/puzzleGenerator';

describe('Puzzle Generator - Unit Tests', () => {
  describe('hasConflictingConstraints', () => {
    it('should detect region + generation conflicts', () => {
      // These combinations are too obvious/redundant
      expect(hasConflictingConstraints(['Kanto'], ['Gen 1'])).toBe(true);
      expect(hasConflictingConstraints(['Johto'], ['Gen 2'])).toBe(true);
      expect(hasConflictingConstraints(['Hoenn'], ['Gen 3'])).toBe(true);
      expect(hasConflictingConstraints(['Sinnoh'], ['Gen 4'])).toBe(true);
      expect(hasConflictingConstraints(['Unova'], ['Gen 5'])).toBe(true);
      expect(hasConflictingConstraints(['Kalos'], ['Gen 6'])).toBe(true);
      expect(hasConflictingConstraints(['Alola'], ['Gen 7'])).toBe(true);
      expect(hasConflictingConstraints(['Galar'], ['Gen 8'])).toBe(true);
      expect(hasConflictingConstraints(['Paldea'], ['Gen 9'])).toBe(true);
      expect(hasConflictingConstraints(['Hisui'], ['Gen 8'])).toBe(true);
    });

    it('should reject ALL region + generation combinations', () => {
      // The logic prevents ANY region + generation combination as redundant
      expect(hasConflictingConstraints(['Kanto'], ['Gen 2'])).toBe(true); // ANY region + gen
      expect(hasConflictingConstraints(['Johto'], ['Gen 4'])).toBe(true); // ANY region + gen
      expect(hasConflictingConstraints(['Hoenn'], ['Gen 6'])).toBe(true); // ANY region + gen
      expect(hasConflictingConstraints(['Sinnoh'], ['Gen 2'])).toBe(true); // ANY region + gen
      expect(hasConflictingConstraints(['Gen 3'], ['Hoenn'])).toBe(true); // Gen + region (reversed)
    });

    it('should detect Basic + other evolution stage conflicts', () => {
      // Basic conflicts with any other evolution stage
      expect(hasConflictingConstraints(['Basic'], ['First'])).toBe(true);
      expect(hasConflictingConstraints(['Basic'], ['Second'])).toBe(true);
      expect(hasConflictingConstraints(['Basic'], ['Final'])).toBe(true);
      expect(hasConflictingConstraints(['First'], ['Basic'])).toBe(true);
      
      // Other evolution stages also conflict (no Pokemon can be multiple stages)
      expect(hasConflictingConstraints(['First'], ['Second'])).toBe(true);
      expect(hasConflictingConstraints(['Second'], ['Final'])).toBe(true);
      expect(hasConflictingConstraints(['First'], ['Final'])).toBe(true);
    });

    it('should allow single evolution stages', () => {
      expect(hasConflictingConstraints(['Basic'], [])).toBe(false);
      expect(hasConflictingConstraints(['First'], [])).toBe(false);
      expect(hasConflictingConstraints(['Second'], [])).toBe(false);
      expect(hasConflictingConstraints(['Final'], [])).toBe(false);
    });

    it('should detect mutually exclusive special category conflicts', () => {
      // Based on the actual mutuallyExclusive array in the code:
      expect(hasConflictingConstraints(['Legendary', 'Mythical'], [])).toBe(true);
      expect(hasConflictingConstraints(['Baby', 'Legendary'], [])).toBe(true);
      expect(hasConflictingConstraints(['Baby', 'Mythical'], [])).toBe(true);
      expect(hasConflictingConstraints(['Ultra-Beast', 'Legendary'], [])).toBe(true);
      expect(hasConflictingConstraints(['Ultra-Beast', 'Mythical'], [])).toBe(true);
      
      // These should NOT conflict (not in the mutually exclusive list)
      expect(hasConflictingConstraints(['Legendary', 'Starter'], [])).toBe(false);
      expect(hasConflictingConstraints(['Mythical', 'Starter'], [])).toBe(false);
      expect(hasConflictingConstraints(['Starter', 'Fossil'], [])).toBe(false);
    });

    it('should handle special category + evolution stage combinations', () => {
      // These combinations should work (Pokemon exist that match both)
      expect(hasConflictingConstraints(['Pseudo-Legendary', 'Final'], [])).toBe(false); // Salamence, Garchomp
      expect(hasConflictingConstraints(['Starter', 'Final'], [])).toBe(false); // Charizard, Blastoise
      
      // Ultra-Beast evolution combinations (Poipole line)
      expect(hasConflictingConstraints(['Ultra-Beast', 'First'], [])).toBe(false); // Poipole is Ultra-Beast + First
      expect(hasConflictingConstraints(['Ultra-Beast', 'Final'], [])).toBe(false); // Naganadel is Ultra-Beast + Final
      
      // These combinations should conflict (impossible/no Pokemon exist)
      expect(hasConflictingConstraints(['Baby', 'Basic'], [])).toBe(true); // Babies evolve past Basic
    });

    it('should allow type combinations', () => {
      // Types can be combined (dual-type Pokemon exist)
      expect(hasConflictingConstraints(['Fire', 'Flying'], [])).toBe(false);
      expect(hasConflictingConstraints(['Water', 'Ice'], [])).toBe(false);
      expect(hasConflictingConstraints(['Electric', 'Steel'], [])).toBe(false);
    });

    it('should work with row and column constraints combined', () => {
      // Test conflicts across both dimensions
      expect(hasConflictingConstraints(['Kanto', 'Fire'], ['Gen 1', 'Water'])).toBe(true); // Kanto + Gen 1
      expect(hasConflictingConstraints(['Basic', 'Fire'], ['First', 'Water'])).toBe(true); // Basic + First
      expect(hasConflictingConstraints(['Legendary', 'Fire'], ['Mythical', 'Water'])).toBe(true); // Legendary + Mythical
      
      // Any region + generation conflicts
      expect(hasConflictingConstraints(['Kanto', 'Fire'], ['Gen 2', 'Water'])).toBe(true); // ANY region + gen
      expect(hasConflictingConstraints(['Johto', 'Fire'], ['Gen 7', 'Water'])).toBe(true); // ANY region + gen
      
      // Valid combinations (no region/gen conflicts, no evolution/special conflicts)
      expect(hasConflictingConstraints(['Fire', 'Water'], ['Grass', 'Electric'])).toBe(false); // Only types
      expect(hasConflictingConstraints(['Basic', 'Fire'], ['Fossil', 'Water'])).toBe(false); // Basic + non-evolution
    });

    it('should handle empty constraint arrays', () => {
      expect(hasConflictingConstraints([], [])).toBe(false);
      expect(hasConflictingConstraints(['Fire'], [])).toBe(false);
      expect(hasConflictingConstraints([], ['Water'])).toBe(false);
    });

    it('should handle single constraint arrays', () => {
      expect(hasConflictingConstraints(['Fire'], ['Water'])).toBe(false);
      expect(hasConflictingConstraints(['Kanto'], ['Gen 1'])).toBe(true);
      expect(hasConflictingConstraints(['Basic'], ['First'])).toBe(true);
    });
  });

  describe('Puzzle Generation Validation', () => {
    it('should identify boring constraint combinations', () => {
      // These would make puzzles too easy/obvious or are impossible
      const boringCombinations = [
        { rows: ['Kanto'], cols: ['Gen 1'] },      // Region + Gen conflicts
        { rows: ['Johto'], cols: ['Gen 2'] },      // Region + Gen conflicts
        { rows: ['Basic'], cols: ['First'] },      // Basic + other evolution conflicts
        { rows: ['Legendary'], cols: ['Mythical'] }, // Mutually exclusive
        { rows: ['Baby'], cols: ['Legendary'] },   // Mutually exclusive
      ];

      boringCombinations.forEach(({ rows, cols }) => {
        expect(hasConflictingConstraints(rows, cols)).toBe(true);
      });
    });

    it('should approve interesting constraint combinations', () => {
      // These make for engaging puzzles - no regions in both dimensions, no gens in both, etc.
      const interestingCombinations = [
        { rows: ['Fire', 'Water'], cols: ['Basic', 'Final'] },
        { rows: ['Starter', 'Fossil'], cols: ['Electric', 'Grass'] },
        { rows: ['Psychic', 'Dragon'], cols: ['Final', 'Pseudo-Legendary'] },
        { rows: ['Flying', 'Steel'], cols: ['Gen 4', 'Gen 5'] }
      ];

      interestingCombinations.forEach(({ rows, cols }) => {
        expect(hasConflictingConstraints(rows, cols)).toBe(false);
      });
    });
  });
});
