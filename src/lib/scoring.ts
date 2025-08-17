/**
 * Comprehensive Scoring System for Pokédoku
 * 
 * This module provides advanced scoring calculations that take into account:
 * - Puzzle difficulty (using real difficulty analysis)
 * - Grid size complexity
 * - Time performance
 * - Wrong guess penalties (hard mode)
 * - Hint penalties
 * - Perfect game bonuses
 */

import { PuzzleDifficultyAnalysis } from './difficultySystem';

export interface ScoringFactors {
  // Puzzle characteristics
  gridSize: '2x2' | '3x3' | '4x4';
  difficultyAnalysis?: PuzzleDifficultyAnalysis | null;
  difficultyScore?: number; // Fallback for legacy puzzles
  
  // Player performance
  totalGuesses: number;
  wrongGuesses: number;
  hintsUsed: number;
  completionTime: number; // in seconds
  
  // Optional modifiers
  isHardMode?: boolean;
  isPerfectGame?: boolean; // Calculated automatically
}

export interface ScoreBreakdown {
  baseScore: number;
  difficultyBonus: number;
  gridSizeBonus: number;
  timeBonus: number;
  efficiencyBonus: number;
  perfectGameBonus: number;
  wrongGuessPenalty: number;
  hintPenalty: number;
  hardModeBonus: number;
  finalScore: number;
  grade: 'S+' | 'S' | 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D';
  maxPossibleScore: number;
}

/**
 * Calculate performance percentage for display
 */
export function calculatePerformancePercentage(factors: ScoringFactors): number {
  const gridDimension = parseInt(factors.gridSize.charAt(0));
  const perfectGuesses = gridDimension * gridDimension;
  
  // Ideal times by grid size
  const idealTimes = { '2x2': 30, '3x3': 90, '4x4': 180 }; // seconds
  const idealTime = idealTimes[factors.gridSize];

  // Performance factors (each 0-100%)
  const guessEfficiency = factors.totalGuesses > 0 ? Math.min(100, (perfectGuesses / factors.totalGuesses) * 100) : 0;
  const timeEfficiency = Math.min(100, (idealTime / factors.completionTime) * 100);
  const hintPenalty = factors.hintsUsed * 10; // 10% penalty per hint
  const wrongGuessPenalty = factors.wrongGuesses * 5; // 5% penalty per wrong guess

  // Overall performance percentage (weighted)
  // Base performance from efficiency (max 80%)
  const basePerformance = (guessEfficiency * 0.4) + (timeEfficiency * 0.4);
  
  // Speed bonus for completing faster than ideal (up to 20% bonus)
  const speedBonus = Math.max(0, Math.min(20, (idealTime - factors.completionTime) / idealTime * 20));
  
  return Math.max(0, 
    basePerformance +              // Base efficiency (max 80%)
    speedBonus +                   // Speed bonus (up to 20%)
    -hintPenalty +                 // Subtract hint penalties
    -wrongGuessPenalty             // Subtract wrong guess penalties
  );
}

/**
 * Calculate performance-based grade (fair across all grid sizes and difficulties)
 */
function calculatePerformanceGrade(factors: ScoringFactors): ScoreBreakdown['grade'] {
  const gridDimension = parseInt(factors.gridSize.charAt(0));
  const perfectGuesses = gridDimension * gridDimension;
  
  // Perfect game detection (for S+ eligibility)
  const isPerfectGame = factors.wrongGuesses === 0 && 
                       factors.hintsUsed === 0 && 
                       factors.totalGuesses === perfectGuesses;

  // Ideal times by grid size
  const idealTimes = { '2x2': 30, '3x3': 90, '4x4': 180 }; // seconds
  const idealTime = idealTimes[factors.gridSize];

  // Performance factors (each 0-100%)
  const guessEfficiency = factors.totalGuesses > 0 ? Math.min(100, (perfectGuesses / factors.totalGuesses) * 100) : 0;
  const timeEfficiency = Math.min(100, (idealTime / factors.completionTime) * 100);
  const hintPenalty = factors.hintsUsed * 10; // 10% penalty per hint
  const wrongGuessPenalty = factors.wrongGuesses * 5; // 5% penalty per wrong guess

  // Overall performance percentage (weighted)
  // Base performance from efficiency (max 80%)
  const basePerformance = (guessEfficiency * 0.4) + (timeEfficiency * 0.4);
  
  // Speed bonus for completing faster than ideal (up to 20% bonus)
  const speedBonus = Math.max(0, Math.min(20, (idealTime - factors.completionTime) / idealTime * 20));
  
  const performanceScore = Math.max(0, 
    basePerformance +              // Base efficiency (max 80%)
    speedBonus +                   // Speed bonus (up to 20%)
    -hintPenalty +                 // Subtract hint penalties
    -wrongGuessPenalty             // Subtract wrong guess penalties
  );

  // Grade thresholds (same for all modes)
  if (isPerfectGame && performanceScore >= 90) return 'S+'; // Achievable with speed bonus
  else if (performanceScore >= 85) return 'S';
  else if (performanceScore >= 75) return 'A+';
  else if (performanceScore >= 65) return 'A';
  else if (performanceScore >= 55) return 'B+';
  else if (performanceScore >= 45) return 'B';
  else if (performanceScore >= 35) return 'C+';
  else if (performanceScore >= 25) return 'C';
  else return 'D';
}

/**
 * Calculate comprehensive score for a completed puzzle
 */
export function calculatePuzzleScore(factors: ScoringFactors): ScoreBreakdown {
  const gridDimension = parseInt(factors.gridSize.charAt(0));
  const totalCells = gridDimension * gridDimension;
  const minPossibleGuesses = totalCells;
  
  // Determine if this is a perfect game
  const isPerfectGame = factors.wrongGuesses === 0 && 
                       factors.hintsUsed === 0 && 
                       factors.totalGuesses === minPossibleGuesses;

  // 1. BASE SCORE (500-2000 points based on grid size)
  const gridSizeMultipliers = { '2x2': 500, '3x3': 1000, '4x4': 2000 };
  const baseScore = gridSizeMultipliers[factors.gridSize];

  // 2. DIFFICULTY BONUS (0-1000 points)
  let difficultyBonus = 0;
  if (factors.difficultyAnalysis) {
    // Use real difficulty analysis (preferred)
    const avgDifficulty = factors.difficultyAnalysis.averageCellDifficulty;
    const normalizedDifficulty = Math.min(1, avgDifficulty / 6); // Scale 0-6 to 0-1
    difficultyBonus = Math.round(normalizedDifficulty * 1000);
  } else if (factors.difficultyScore) {
    // Fallback to legacy difficulty score
    difficultyBonus = Math.round(factors.difficultyScore * 1000);
  }

  // 3. GRID SIZE BONUS (complexity bonus for larger grids)
  const gridSizeBonuses = { '2x2': 0, '3x3': 200, '4x4': 500 };
  const gridSizeBonus = gridSizeBonuses[factors.gridSize];

  // 4. TIME BONUS (up to 500 points for fast completion)
  const idealTimes = { '2x2': 30, '3x3': 90, '4x4': 180 }; // seconds
  const idealTime = idealTimes[factors.gridSize];
  const timeBonus = Math.max(0, Math.round((idealTime - factors.completionTime) * (500 / idealTime)));

  // 5. EFFICIENCY BONUS (bonus for minimal guesses)
  const excessGuesses = Math.max(0, factors.totalGuesses - minPossibleGuesses);
  const maxEfficiencyBonus = 300;
  const efficiencyBonus = Math.max(0, Math.round(maxEfficiencyBonus - (excessGuesses * 30)));

  // 6. PERFECT GAME BONUS
  const perfectGameBonus = isPerfectGame ? 1000 : 0;

  // 7. HARD MODE BONUS (25% bonus for playing in hard guessing mode)
  const hardModeBonus = factors.isHardMode ? Math.round((baseScore + difficultyBonus) * 0.25) : 0;

  // 8. PENALTIES
  const wrongGuessPenalty = factors.wrongGuesses * 100;
  const hintPenalty = factors.hintsUsed * 150;

  // FINAL SCORE CALCULATION
  const rawScore = baseScore + difficultyBonus + gridSizeBonus + timeBonus + 
                   efficiencyBonus + perfectGameBonus + hardModeBonus - 
                   wrongGuessPenalty - hintPenalty;
  
  const finalScore = Math.max(50, rawScore); // Minimum score of 50

  // PERFORMANCE-BASED GRADE CALCULATION (NEW FAIR SYSTEM)
  const grade = calculatePerformanceGrade(factors);

  // Max possible score (for display purposes)
  const maxPossibleScore = baseScore + 1000 + gridSizeBonus + 500 + maxEfficiencyBonus + 
                          1000 + (factors.isHardMode ? Math.round((baseScore + 1000) * 0.25) : 0);

  return {
    baseScore,
    difficultyBonus,
    gridSizeBonus,
    timeBonus,
    efficiencyBonus,
    perfectGameBonus,
    wrongGuessPenalty,
    hintPenalty,
    hardModeBonus,
    finalScore,
    grade,
    maxPossibleScore
  };
}

/**
 * Format score breakdown for display
 */
export function formatScoreBreakdown(breakdown: ScoreBreakdown): string {
  const lines = [
    `Final Score: ${breakdown.finalScore.toLocaleString()} (Grade: ${breakdown.grade})`,
    '',
    'Score Breakdown:',
    `  Base Score (${breakdown.baseScore >= 2000 ? '4x4' : breakdown.baseScore >= 1000 ? '3x3' : '2x2'}): +${breakdown.baseScore.toLocaleString()}`,
  ];

  if (breakdown.difficultyBonus > 0) {
    lines.push(`  Difficulty Bonus: +${breakdown.difficultyBonus.toLocaleString()}`);
  }
  if (breakdown.gridSizeBonus > 0) {
    lines.push(`  Grid Size Bonus: +${breakdown.gridSizeBonus.toLocaleString()}`);
  }
  if (breakdown.timeBonus > 0) {
    lines.push(`  Time Bonus: +${breakdown.timeBonus.toLocaleString()}`);
  }
  if (breakdown.efficiencyBonus > 0) {
    lines.push(`  Efficiency Bonus: +${breakdown.efficiencyBonus.toLocaleString()}`);
  }
  if (breakdown.perfectGameBonus > 0) {
    lines.push(`  Perfect Game Bonus: +${breakdown.perfectGameBonus.toLocaleString()}`);
  }
  if (breakdown.hardModeBonus > 0) {
    lines.push(`  Hard Mode Bonus: +${breakdown.hardModeBonus.toLocaleString()}`);
  }
  if (breakdown.wrongGuessPenalty > 0) {
    lines.push(`  Wrong Guess Penalty: -${breakdown.wrongGuessPenalty.toLocaleString()}`);
  }
  if (breakdown.hintPenalty > 0) {
    lines.push(`  Hint Penalty: -${breakdown.hintPenalty.toLocaleString()}`);
  }

  lines.push('');
  lines.push(`Max Possible Score: ${breakdown.maxPossibleScore.toLocaleString()}`);
  lines.push(`Score Percentage: ${Math.round((breakdown.finalScore / breakdown.maxPossibleScore) * 100)}%`);

  return lines.join('\n');
}

/**
 * Get grade color for UI display
 */
export function getGradeColor(grade: ScoreBreakdown['grade']): string {
  switch (grade) {
    case 'S+': return 'text-purple-600 bg-purple-100';
    case 'S': return 'text-yellow-600 bg-yellow-100';
    case 'A+': return 'text-green-600 bg-green-100';
    case 'A': return 'text-green-500 bg-green-50';
    case 'B+': return 'text-blue-600 bg-blue-100';
    case 'B': return 'text-blue-500 bg-blue-50';
    case 'C+': return 'text-orange-600 bg-orange-100';
    case 'C': return 'text-orange-500 bg-orange-50';
    case 'D': return 'text-red-600 bg-red-100';
    default: return 'text-gray-600 bg-gray-100';
  }
}

/**
 * Legacy compatibility function for daily puzzles
 */
export function calculateDailyPuzzleScore(
  difficulty: number,
  completionTime: number,
  hintsUsed: number,
  gridSize: '2x2' | '3x3' | '4x4',
  wrongGuesses: number = 0,
  totalGuesses?: number,
  isHardMode?: boolean,
  difficultyAnalysis?: PuzzleDifficultyAnalysis
): number {
  const gridDimension = parseInt(gridSize.charAt(0));
  const estimatedTotalGuesses = totalGuesses || (gridDimension * gridDimension + wrongGuesses);

  const factors: ScoringFactors = {
    gridSize,
    difficultyAnalysis,
    difficultyScore: difficulty,
    totalGuesses: estimatedTotalGuesses,
    wrongGuesses,
    hintsUsed,
    completionTime,
    isHardMode
  };

  const breakdown = calculatePuzzleScore(factors);
  return breakdown.finalScore;
}
