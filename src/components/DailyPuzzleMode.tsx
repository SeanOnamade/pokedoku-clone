/**
 * Daily Puzzle Mode Component
 * 
 * This component provides a dedicated interface for daily puzzles with:
 * - Automatic puzzle loading for today's date
 * - Progress saving and loading
 * - Completion tracking and scoring
 * - Daily stats and streaks
 */

import React, { useState, useEffect } from 'react';
import PuzzleGrid from './PuzzleGrid';
import { Button } from './ui/button';
import { 
  getTodaysPuzzle, 
  getUserDailyAttempt, 
  saveUserAttempt,
  calculateDailyPuzzleScore,
  getUserDailyStats,
  type DailyPuzzle,
  type DailyPuzzleAttempt
} from '@/lib/dailyPuzzles';
import { type GridCell } from '@/types';
import { Clock, Trophy, Flame, Target, Calendar } from 'lucide-react';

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

  // Timer for tracking completion time
  useEffect(() => {
    if (!userAttempt?.is_completed) {
      const timer = setInterval(() => {
        setCurrentTime(Date.now());
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [userAttempt?.is_completed]);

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

  const handleGridChange = async (newGrid: GridCell[][]) => {
    if (!dailyPuzzle) return;

    try {
      // Save progress automatically
      await saveUserAttempt(
        dailyPuzzle.id,
        newGrid,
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

  const handlePuzzleComplete = async (completedGrid: GridCell[][]) => {
    if (!dailyPuzzle) return;

    const completionTime = Math.floor((currentTime - startTime) / 1000);
    const score = calculateDailyPuzzleScore(
      dailyPuzzle.difficulty_score,
      completionTime,
      hintsUsed,
      gridSize
    );

    try {
      // Save completed attempt
      const savedAttempt = await saveUserAttempt(
        dailyPuzzle.id,
        completedGrid,
        hintsUsed,
        true, // completed
        completionTime,
        score,
        gridSize
      );

      if (savedAttempt) {
        setUserAttempt(savedAttempt);
        // Reload stats to reflect new completion
        loadUserStats();
      }
    } catch (error) {
      console.error('Error saving completion:', error);
    }
  };

  const handleHintUsed = () => {
    setHintsUsed(prev => prev + 1);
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
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Daily Puzzle Unavailable</h2>
          <p className="text-gray-600 mb-6">
            {error || `No daily puzzle is available for ${gridSize} today.`}
          </p>
        </div>
        <Button onClick={onBack} variant="outline">
          Back to Game Selection
        </Button>
      </div>
    );
  }

  const currentElapsedTime = userAttempt?.is_completed 
    ? userAttempt.completion_time || 0
    : Math.floor((currentTime - startTime) / 1000);

  return (
    <div className="max-w-6xl mx-auto p-4">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <Button onClick={onBack} variant="outline" size="sm">
            ← Back
          </Button>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-800">Daily Puzzle</h1>
            <p className="text-sm text-gray-600">{formatDate(dailyPuzzle.date)}</p>
          </div>
          <div className="w-20" /> {/* Spacer for centering */}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-3 border text-center">
            <Clock className="w-5 h-5 text-blue-500 mx-auto mb-1" />
            <p className="text-sm text-gray-600">Time</p>
            <p className="font-bold text-lg">{formatTime(currentElapsedTime)}</p>
          </div>

          <div className="bg-white rounded-lg p-3 border text-center">
            <Target className="w-5 h-5 text-purple-500 mx-auto mb-1" />
            <p className="text-sm text-gray-600">Hints Used</p>
            <p className="font-bold text-lg">{hintsUsed}</p>
          </div>

          {userStats && (
            <>
              <div className="bg-white rounded-lg p-3 border text-center">
                <Flame className="w-5 h-5 text-orange-500 mx-auto mb-1" />
                <p className="text-sm text-gray-600">Streak</p>
                <p className="font-bold text-lg">{userStats.currentStreak}</p>
              </div>

              <div className="bg-white rounded-lg p-3 border text-center">
                <Trophy className="w-5 h-5 text-yellow-500 mx-auto mb-1" />
                <p className="text-sm text-gray-600">Best Score</p>
                <p className="font-bold text-lg">{userStats.bestScore}</p>
              </div>
            </>
          )}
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
        puzzle={{
          rowConstraints: dailyPuzzle.constraints_data.rowConstraints,
          colConstraints: dailyPuzzle.constraints_data.colConstraints,
          difficulty: dailyPuzzle.difficulty_score
        }}
        initialGrid={userAttempt?.grid_state}
        onGridChange={handleGridChange}
        onPuzzleComplete={handlePuzzleComplete}
        onHintUsed={handleHintUsed}
        isDailyMode={true}
        readonly={userAttempt?.is_completed || false}
      />

      {/* Additional Info */}
      <div className="mt-6 text-center text-sm text-gray-500">
        <p>
          Difficulty: {Math.round(dailyPuzzle.difficulty_score * 100)}% • 
          Grid Size: {gridSize} • 
          Daily puzzles reset at midnight UTC
        </p>
      </div>
    </div>
  );
}
