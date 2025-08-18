/**
 * Daily Puzzle Mode Component
 * 
 * This component provides a dedicated interface for daily puzzles with:
 * - Automatic puzzle loading for today's date
 * - Progress saving and loading
 * - Completion tracking and scoring
 * - Daily stats and streaks
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import PuzzleGrid from './PuzzleGrid';
import { Button } from './ui/button';
import { 
  getTodaysPuzzle, 
  getUserDailyAttempt, 
  saveUserAttempt,
  getUserDailyStats,
  type DailyPuzzle,
  type DailyPuzzleAttempt
} from '@/lib/dailyPuzzles';
import { calculatePuzzleScore, type ScoringFactors, type ScoreBreakdown } from '@/lib/scoring';
import { PuzzleCompletionData } from './PuzzleGrid';
import { type GridCell } from '@/types';
import { savePuzzleCompletion } from '@/lib/galleryService';
import { Trophy, Calendar } from 'lucide-react';

interface DailyPuzzleModeProps {
  gridSize: '2x2' | '3x3' | '4x4';
  onBack: () => void;
}

interface UserStats {
  totalCompleted: number;
  currentStreak: number;
  bestScore: number;
  averageTime: number;
}

export function DailyPuzzleMode({ gridSize, onBack }: DailyPuzzleModeProps) {
  const [dailyPuzzle, setDailyPuzzle] = useState<DailyPuzzle | null>(null);
  const [userAttempt, setUserAttempt] = useState<DailyPuzzleAttempt | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number>(Date.now());
  const [currentTime, setCurrentTime] = useState<number>(Date.now());
  const [hintsUsed, setHintsUsed] = useState(0);

  // Current grid state ref for auto-saving
  const currentGridRef = useRef<GridCell[][]>([]);

  // Timer for tracking completion time
  useEffect(() => {
    if (!userAttempt?.is_completed) {
      const timer = setInterval(() => {
        setCurrentTime(Date.now());
      }, 1000);
      return () => clearInterval(timer);
    }
    // No cleanup needed when completed, timer is already cleared
  }, [userAttempt?.is_completed]);

  // Auto-save every 10 seconds
  useEffect(() => {
    if (!dailyPuzzle || userAttempt?.is_completed) return;

    const autoSaveInterval = setInterval(async () => {
      if (currentGridRef.current.length > 0) {
        console.log('🔄 Auto-saving puzzle progress...');
        await saveCurrentProgress();
      }
    }, 10000); // Save every 10 seconds

    return () => clearInterval(autoSaveInterval);
  }, [dailyPuzzle, userAttempt?.is_completed, hintsUsed]);

  // Save on window beforeunload (navigation away, refresh, close)
  useEffect(() => {
    const handleBeforeUnload = async (event: BeforeUnloadEvent) => {
      if (currentGridRef.current.length > 0 && !userAttempt?.is_completed) {
        // Save progress before user leaves
        await saveCurrentProgress();
        console.log('💾 Saved progress before navigation');
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dailyPuzzle, userAttempt?.is_completed, hintsUsed]);

  // Save on visibility change (tab switch, minimize)
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.hidden && currentGridRef.current.length > 0 && !userAttempt?.is_completed) {
        console.log('👁️ Tab hidden, saving progress...');
        await saveCurrentProgress();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [dailyPuzzle, userAttempt?.is_completed, hintsUsed]);

  // Save current progress before switching grid sizes
  useEffect(() => {
    return () => {
      // Cleanup function - save progress when component unmounts or gridSize changes
      if (currentGridRef.current.length > 0 && dailyPuzzle && !userAttempt?.is_completed) {
        console.log('💾 Saving progress before grid size change...');
        saveCurrentProgress();
      }
    };
  }, [gridSize]);

  // Load today's puzzle and user's attempt
  useEffect(() => {
    loadDailyPuzzle();
    loadUserStats();
  }, [gridSize]);

  const loadDailyPuzzle = async () => {
    setLoading(true);
    setError(null);

    try {
      // Load today's puzzle
      const puzzle = await getTodaysPuzzle(gridSize);
      
      if (!puzzle) {
        setError(`No daily puzzle available for ${gridSize} today. Check back later!`);
        setLoading(false);
        return;
      }

      setDailyPuzzle(puzzle);

      // Load user's existing attempt
      const attempt = await getUserDailyAttempt(gridSize);
      setUserAttempt(attempt);

      // Initialize the grid ref with the loaded grid state
      if (attempt?.grid_state) {
        currentGridRef.current = attempt.grid_state;
      } else {
        currentGridRef.current = [];
      }

      // Set start time based on existing attempt or current time
      if (attempt) {
        setStartTime(new Date(attempt.started_at).getTime());
        setHintsUsed(attempt.hints_used);
      } else {
        setStartTime(Date.now());
        setHintsUsed(0);
      }

    } catch (error) {
      console.error('Error loading daily puzzle:', error);
      setError('Failed to load daily puzzle. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const loadUserStats = async () => {
    try {
      const stats = await getUserDailyStats();
      setUserStats(stats);
    } catch (error) {
      console.error('Error loading user stats:', error);
    }
  };

  const saveCurrentProgress = async () => {
    if (!dailyPuzzle || currentGridRef.current.length === 0) return;

    try {
      await saveUserAttempt(
        dailyPuzzle.id,
        currentGridRef.current,
        hintsUsed,
        false, // not completed yet
        undefined, // completion time
        undefined, // score
        gridSize
      );
    } catch (error) {
      console.error('Error saving progress:', error);
    }
  };

  const handleGridChange = async (newGrid: GridCell[][]) => {
    if (!dailyPuzzle) return;

    // Update the ref for auto-saving
    currentGridRef.current = newGrid;

    try {
      // Save progress immediately and synchronously
      console.log('💾 Saving puzzle progress immediately...');
      const savedAttempt = await saveUserAttempt(
        dailyPuzzle.id,
        newGrid,
        hintsUsed,
        false, // not completed yet
        undefined, // completion time
        undefined, // score
        gridSize
      );
      
      if (savedAttempt) {
        // Update the user attempt state to reflect the saved progress
        setUserAttempt(savedAttempt);
        console.log('✅ Progress saved successfully');
      }
    } catch (error) {
      console.error('Error saving progress:', error);
    }
  };

  const handlePuzzleComplete = async (completionData: PuzzleCompletionData) => {
    if (!dailyPuzzle) return;

    // Calculate comprehensive score using new scoring system
    const scoringFactors: ScoringFactors = {
      gridSize,
      difficultyAnalysis: completionData.difficultyAnalysis,
      difficultyScore: dailyPuzzle.difficulty_score, // fallback
      totalGuesses: completionData.totalGuesses,
      wrongGuesses: completionData.wrongGuesses,
      hintsUsed: completionData.hintsUsed,
      completionTime: completionData.completionTime,
      isHardMode: completionData.isHardMode
    };

    const scoreBreakdown = calculatePuzzleScore(scoringFactors);
    console.log('🏆 Score breakdown:', scoreBreakdown);

    try {
      // Save completed attempt with new score
      const savedAttempt = await saveUserAttempt(
        dailyPuzzle.id,
        completionData.grid,
        completionData.hintsUsed,
        true, // completed
        completionData.completionTime,
        scoreBreakdown.finalScore,
        gridSize
      );

      if (savedAttempt) {
        setUserAttempt(savedAttempt);
        // Reload stats to reflect new completion
        loadUserStats();
        
        // Store score breakdown for potential display
        console.log(`🎯 Final Score: ${scoreBreakdown.finalScore} (Grade: ${scoreBreakdown.grade})`);

        // Save to gallery for authenticated users
        await savePuzzleCompletion({
          puzzleType: 'daily',
          dailyPuzzleId: dailyPuzzle.id,
          gridSize,
          completedGrid: completionData.grid,
          rowConstraints: dailyPuzzle.constraints_data?.rowConstraints || [],
          columnConstraints: dailyPuzzle.constraints_data?.colConstraints || [],
          completionTime: completionData.completionTime * 1000, // Convert to milliseconds
          score: scoreBreakdown.finalScore,
          grade: scoreBreakdown.grade,
          hintsUsed: completionData.hintsUsed,
          wrongGuesses: completionData.wrongGuesses,
          difficultyScore: (() => {
            // Prefer calculated difficulty from completion data analysis
            if (completionData.difficultyAnalysis) {
              return completionData.difficultyAnalysis.averageCellDifficulty / 6;
            }
            // Fallback to stored difficulty score
            return dailyPuzzle.difficulty_score;
          })(),
          scoringFactors,
        });
      }
    } catch (error) {
      console.error('Error saving completion:', error);
    }
  };

  const handleHintUsed = () => {
    setHintsUsed(prev => prev + 1);
  };

  const handleReplay = async () => {
    if (!dailyPuzzle) return;

    // Reset local state
    setHintsUsed(0);
    setStartTime(Date.now());
    setCurrentTime(Date.now());
    
    // Clear the current grid ref
    currentGridRef.current = [];
    
    // Clear saved progress by saving an empty grid
    try {
      await saveUserAttempt(
        dailyPuzzle.id,
        [], // empty grid
        0, // reset hints
        false, // not completed
        undefined,
        undefined,
        gridSize
      );
      
      // Reload the puzzle to refresh the grid
      await loadDailyPuzzle();
      console.log('🔄 Puzzle reset successfully');
    } catch (error) {
      console.error('Error resetting puzzle:', error);
    }
  };

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (date: string): string => {
    // Parse date as local date to avoid timezone issues
    // date comes in format "2025-08-08"
    const [year, month, day] = date.split('-').map(Number);
    const localDate = new Date(year, month - 1, day); // month is 0-indexed
    
    return localDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Memoize the puzzle object to prevent unnecessary re-renders
  const memoizedPuzzle = useMemo(() => {
    if (!dailyPuzzle) return undefined;
    return {
      rowConstraints: dailyPuzzle.constraints_data.rowConstraints,
      colConstraints: dailyPuzzle.constraints_data.colConstraints,
      difficulty: dailyPuzzle.difficulty_score
    };
  }, [dailyPuzzle]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading today's daily puzzle...</p>
        </div>
      </div>
    );
  }

  if (error || !dailyPuzzle) {
    return (
      <div className="text-center py-8">
        <div className="mb-6">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Daily Puzzle Unavailable</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            {error || `No daily puzzle is available for ${gridSize} today.`}
          </p>
        </div>
        <Button onClick={onBack} variant="outline">
          Back to Game Selection
        </Button>
      </div>
    );
  }



  return (
    <div className="max-w-6xl mx-auto p-4">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <Button onClick={onBack} variant="outline" size="sm">
            ← Back
          </Button>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white" style={{ color: 'var(--text-primary)' }}>
              Daily Puzzle
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-300" style={{ color: 'var(--text-secondary)' }}>
              {formatDate(dailyPuzzle.date)}
            </p>
          </div>
          <div className="w-20" /> {/* Spacer for centering */}
        </div>



        {/* Completion Status */}
        {userAttempt?.is_completed && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-center">
              <Trophy className="w-6 h-6 text-green-600 mr-2" />
              <div className="text-center">
                <p className="font-bold text-green-800">Puzzle Completed!</p>
                <p className="text-sm text-green-600">
                  Score: {userAttempt.score} • Time: {formatTime(userAttempt.completion_time || 0)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Puzzle Grid */}
      <PuzzleGrid
        size={gridSize}
        puzzle={memoizedPuzzle}
        initialGrid={userAttempt?.grid_state}
        onGridChange={handleGridChange}
        onPuzzleComplete={handlePuzzleComplete}
        onHintUsed={handleHintUsed}
        onReplay={handleReplay}
        isDailyMode={true}
        readonly={userAttempt?.is_completed || false}
        externalStartTime={startTime}
        externalCurrentTime={currentTime}
      />

      {/* Additional Info */}
      <div className="mt-6 text-center text-sm text-gray-500">
        <p>
          Grid Size: {gridSize} • 
          Daily puzzles reset at midnight UTC
        </p>
      </div>
    </div>
  );
}
