/**
 * Simplified Daily Puzzles Tests
 * 
 * Focused on testing business logic without complex mocking
 */

import { describe, it, expect } from '@jest/globals';
import { calculateDailyPuzzleScore } from '@/lib/dailyPuzzles';

describe('Daily Puzzles - Business Logic', () => {
  describe('calculateDailyPuzzleScore', () => {
    it('should calculate score correctly for fast completion', () => {
      // calculateDailyPuzzleScore(difficulty, completionTime, hintsUsed, gridSize)
      const result = calculateDailyPuzzleScore(0.8, 30, 0, '2x2'); // High difficulty, 30 seconds, no hints, 2x2 grid
      
      // Score should be high for fast completion with high difficulty
      expect(result).toBeGreaterThan(700);
      expect(result).toBeLessThanOrEqual(1000);
    });

    it('should calculate score correctly with hints penalty', () => {
      const result = calculateDailyPuzzleScore(0.5, 60, 2, '3x3'); // Medium difficulty, 60 seconds, 2 hints, 3x3 grid
      
      // Should have penalty for hints
      const resultWithoutHints = calculateDailyPuzzleScore(0.5, 60, 0, '3x3');
      expect(result).toBeLessThan(resultWithoutHints);
    });

    it('should enforce minimum score', () => {
      const result = calculateDailyPuzzleScore(0.1, 3600, 10, '4x4'); // Low difficulty, very slow with many hints
      
      // Should still get minimum score
      expect(result).toBeGreaterThanOrEqual(100);
    });

    it('should scale time bonus by grid size', () => {
      const difficulty = 0.5;
      const fastTime = 30; // 30 seconds - fast for all grid sizes
      const hints = 0;
      
      const score2x2 = calculateDailyPuzzleScore(difficulty, fastTime, hints, '2x2');
      const score3x3 = calculateDailyPuzzleScore(difficulty, fastTime, hints, '3x3');
      const score4x4 = calculateDailyPuzzleScore(difficulty, fastTime, hints, '4x4');
      
      // All should be positive
      expect(score2x2).toBeGreaterThan(0);
      expect(score3x3).toBeGreaterThan(0);
      expect(score4x4).toBeGreaterThan(0);
      
      // With same fast time, larger grids should have higher time bonus
      // 2x2 ideal: 60s, bonus: (60-30)*2 = 60
      // 3x3 ideal: 90s, bonus: (90-30)*2 = 120  
      // 4x4 ideal: 120s, bonus: (120-30)*2 = 180
      expect(score3x3).toBeGreaterThan(score2x2);
      expect(score4x4).toBeGreaterThan(score3x3);
    });

    it('should handle edge cases gracefully', () => {
      // Zero time
      expect(() => calculateDailyPuzzleScore(0.5, 0, 0, '2x2')).not.toThrow();
      
      // Negative time (shouldn't happen but handle gracefully)
      expect(() => calculateDailyPuzzleScore(0.5, -10, 0, '2x2')).not.toThrow();
      
      // Negative hints (shouldn't happen but handle gracefully)
      expect(() => calculateDailyPuzzleScore(0.5, 60, -1, '2x2')).not.toThrow();
    });
  });
});
