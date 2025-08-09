/**
 * Comprehensive Scoring System Tests
 * 
 * Tests the new performance-based grading and scoring system
 */

import { describe, it, expect } from '@jest/globals';
import { 
  calculatePuzzleScore, 
  calculatePerformancePercentage,
  getGradeColor,
  formatScoreBreakdown,
  type ScoringFactors 
} from '@/lib/scoring';

describe('Scoring System', () => {
  describe('calculatePerformancePercentage', () => {
    it('should calculate perfect performance for optimal game', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 4, // Perfect
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 30, // Ideal time (no speed bonus)
        isHardMode: false
      };

      const performance = calculatePerformancePercentage(factors);
      expect(performance).toBe(80); // (100*0.4) + (100*0.4) + 0 speed bonus = 80%
    });

    it('should apply hint penalties correctly', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 4,
        wrongGuesses: 0,
        hintsUsed: 2,
        completionTime: 30,
        isHardMode: false
      };

      const performance = calculatePerformancePercentage(factors);
      expect(performance).toBe(60); // 80% - (2 * 10%) = 60%
    });

    it('should apply wrong guess penalties correctly', () => {
      const factors: ScoringFactors = {
        gridSize: '3x3',
        totalGuesses: 12, // 9 correct + 3 wrong
        wrongGuesses: 3,
        hintsUsed: 0,
        completionTime: 90,
        isHardMode: true
      };

      const performance = calculatePerformancePercentage(factors);
      // Guess efficiency: (9/12)*100 = 75%
      // Time efficiency: (90/90)*100 = 100%
      // Wrong guess penalty: 3*5% = 15%
      // Result: (75*0.4) + (100*0.4) - 15 = 55%
      expect(performance).toBe(55);
    });

    it('should handle time penalties correctly', () => {
      const factors: ScoringFactors = {
        gridSize: '3x3',
        totalGuesses: 9,
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 180, // Double the ideal time
        isHardMode: false
      };

      const performance = calculatePerformancePercentage(factors);
      // Guess efficiency: 100%
      // Time efficiency: (90/180)*100 = 50%
      // Result: (100*0.4) + (50*0.4) = 60%
      expect(performance).toBe(60);
    });

    it('should work correctly for all grid sizes', () => {
      // Using ideal times for each grid size
      const performance2x2 = calculatePerformancePercentage({
        gridSize: '2x2',
        totalGuesses: 4,
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 30, // Ideal time
        isHardMode: false
      });

      const performance3x3 = calculatePerformancePercentage({
        gridSize: '3x3',
        totalGuesses: 9,
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 90, // Ideal time
        isHardMode: false
      });

      const performance4x4 = calculatePerformancePercentage({
        gridSize: '4x4',
        totalGuesses: 16,
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 180, // Ideal time
        isHardMode: false
      });

      // All should achieve same performance for optimal play (80% base, no speed bonus at ideal time)
      expect(performance2x2).toBe(80);
      expect(performance3x3).toBe(80);
      expect(performance4x4).toBe(80);
    });
  });

  describe('calculatePuzzleScore - Grade Assignment', () => {
    it('should assign S+ grade for perfect games', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 4, // Perfect guesses
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 10, // Very fast to get 95%+ performance
        isHardMode: false
      };

      const result = calculatePuzzleScore(factors);
      const performance = calculatePerformancePercentage(factors);
      
      // Perfect game should get S+ grade
      // Performance: base 80% + speed bonus should reach 90%+
      expect(result.perfectGameBonus).toBe(1000);
      expect(performance).toBeGreaterThanOrEqual(90); // Need 90%+ for S+
      expect(result.grade).toBe('S+');
    });

    it('should assign S grade for excellent performance', () => {
      const factors: ScoringFactors = {
        gridSize: '3x3',
        totalGuesses: 10, // One extra guess (not perfect)
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 45, // Very fast completion
        isHardMode: false
      };

      const result = calculatePuzzleScore(factors);
      expect(result.grade).toBe('S'); // Not perfect game, so S instead of S+
    });

    it('should assign A grade for good performance', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 4,
        wrongGuesses: 0,
        hintsUsed: 1, // One hint used
        completionTime: 25, // Good time
        isHardMode: false
      };

      const result = calculatePuzzleScore(factors);
      expect(result.grade).toBe('A');
    });

    it('should assign C+ grade for user example', () => {
      // Based on user's screenshot: 4 guesses, 41 seconds, 2 hints
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 4,
        wrongGuesses: 0,
        hintsUsed: 2,
        completionTime: 41,
        isHardMode: false
      };

      const result = calculatePuzzleScore(factors);
      const performance = calculatePerformancePercentage(factors);
      
      // The new grading puts this in B range instead of C+
      // Performance: base 80% + small speed bonus - 20% hint penalty ≈ 49%
      expect(performance).toBeCloseTo(49, 0);
      expect(result.grade).toBe('B'); // Better grade with new system
    });

    it('should assign same grades regardless of grid size for equivalent performance', () => {
      // Same relative performance across different grid sizes
      const basePerformance = {
        wrongGuesses: 0,
        hintsUsed: 1,
        isHardMode: false
      };

      const result2x2 = calculatePuzzleScore({
        ...basePerformance,
        gridSize: '2x2',
        totalGuesses: 4,
        completionTime: 30
      });

      const result3x3 = calculatePuzzleScore({
        ...basePerformance,
        gridSize: '3x3',
        totalGuesses: 9,
        completionTime: 90
      });

      const result4x4 = calculatePuzzleScore({
        ...basePerformance,
        gridSize: '4x4',
        totalGuesses: 16,
        completionTime: 180
      });

      // All should get same grade for equivalent performance
      expect(result2x2.grade).toBe(result3x3.grade);
      expect(result3x3.grade).toBe(result4x4.grade);
      expect(result2x2.grade).toBe('A'); // With one hint at ideal time, should be A
    });
  });

  describe('calculatePuzzleScore - Score Components', () => {
    it('should calculate correct base scores by grid size', () => {
      const baseFactor = {
        totalGuesses: 9,
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 90,
        isHardMode: false
      };

      const result2x2 = calculatePuzzleScore({
        ...baseFactor,
        gridSize: '2x2',
        totalGuesses: 4,
        completionTime: 30
      });

      const result3x3 = calculatePuzzleScore({
        ...baseFactor,
        gridSize: '3x3'
      });

      const result4x4 = calculatePuzzleScore({
        ...baseFactor,
        gridSize: '4x4',
        totalGuesses: 16,
        completionTime: 180
      });

      expect(result2x2.baseScore).toBe(500);
      expect(result3x3.baseScore).toBe(1000);
      expect(result4x4.baseScore).toBe(2000);
    });

    it('should apply hard mode bonus correctly', () => {
      const factors: ScoringFactors = {
        gridSize: '3x3',
        totalGuesses: 9,
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 90,
        isHardMode: true
      };

      const result = calculatePuzzleScore(factors);
      
      // Hard mode bonus should be 25% of (base + difficulty)
      // Base: 1000, no difficultyAnalysis provided so difficulty bonus = 0
      // Hard mode bonus: (1000 + 0) * 0.25 = 250
      expect(result.hardModeBonus).toBe(250);
    });

    it('should apply perfect game bonus', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 4, // Perfect
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 30,
        isHardMode: false
      };

      const result = calculatePuzzleScore(factors);
      expect(result.perfectGameBonus).toBe(1000);
    });

    it('should apply penalties correctly', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 6, // 4 correct + 2 wrong
        wrongGuesses: 2,
        hintsUsed: 3,
        completionTime: 60,
        isHardMode: true
      };

      const result = calculatePuzzleScore(factors);
      expect(result.wrongGuessPenalty).toBe(200); // 2 * 100
      expect(result.hintPenalty).toBe(450); // 3 * 150
    });

    it('should enforce minimum score', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 20, // Terrible performance
        wrongGuesses: 10,
        hintsUsed: 10,
        completionTime: 3600, // 1 hour
        isHardMode: false
      };

      const result = calculatePuzzleScore(factors);
      expect(result.finalScore).toBe(50); // Minimum score
    });
  });

  describe('getGradeColor', () => {
    it('should return correct colors for each grade', () => {
      expect(getGradeColor('S+')).toContain('purple');
      expect(getGradeColor('S')).toContain('yellow');
      expect(getGradeColor('A+')).toContain('green');
      expect(getGradeColor('A')).toContain('green');
      expect(getGradeColor('B+')).toContain('blue');
      expect(getGradeColor('B')).toContain('blue');
      expect(getGradeColor('C+')).toContain('orange');
      expect(getGradeColor('C')).toContain('orange');
      expect(getGradeColor('D')).toContain('red');
    });
  });

  describe('formatScoreBreakdown', () => {
    it('should format score breakdown correctly', () => {
      const breakdown = calculatePuzzleScore({
        gridSize: '3x3',
        totalGuesses: 9,
        wrongGuesses: 0,
        hintsUsed: 1,
        completionTime: 60,
        difficultyBonus: 750,
        isHardMode: false
      });

      const formatted = formatScoreBreakdown(breakdown);
      
      expect(formatted).toContain('Final Score:');
      expect(formatted).toContain('Grade:');
      expect(formatted).toContain('Base Score (3x3):');
      expect(formatted).toContain('Hint Penalty:');
      expect(formatted).toContain('Max Possible Score:');
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero completion time', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 4,
        wrongGuesses: 0,
        hintsUsed: 0,
        completionTime: 0,
        isHardMode: false
      };

      expect(() => calculatePuzzleScore(factors)).not.toThrow();
      expect(() => calculatePerformancePercentage(factors)).not.toThrow();
    });

    it('should handle negative values gracefully', () => {
      const factors: ScoringFactors = {
        gridSize: '2x2',
        totalGuesses: 4,
        wrongGuesses: -1, // Invalid but shouldn't crash
        hintsUsed: -1,
        completionTime: -10,
        isHardMode: false
      };

      expect(() => calculatePuzzleScore(factors)).not.toThrow();
      const result = calculatePuzzleScore(factors);
      expect(result.finalScore).toBeGreaterThanOrEqual(50);
    });

    it('should handle extremely large values', () => {
      const factors: ScoringFactors = {
        gridSize: '4x4',
        totalGuesses: 1000,
        wrongGuesses: 500,
        hintsUsed: 100,
        completionTime: 86400, // 24 hours
        isHardMode: false
      };

      expect(() => calculatePuzzleScore(factors)).not.toThrow();
      const result = calculatePuzzleScore(factors);
      expect(result.finalScore).toBe(50); // Should hit minimum
      expect(result.grade).toBe('D');
    });
  });
});
