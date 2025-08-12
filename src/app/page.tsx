'use client';

import { useState, useEffect } from 'react';
import PuzzleGrid from '@/components/PuzzleGrid';
import { DailyPuzzleMode } from '@/components/DailyPuzzleMode';
import Header from '@/components/Header';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { isDatabasePopulated } from '@/lib/supabase';
import { useSettings } from '@/contexts/SettingsContext';
import { Calendar, Shuffle } from 'lucide-react';
import { SharedPuzzle } from '@/lib/puzzleSharing';

type GameMode = 'random' | 'daily' | 'shared';

export default function Home() {
  const { settings } = useSettings();
  const [gridSize, setGridSize] = useState<'2x2' | '3x3' | '4x4'>(settings.defaultGridSize);
  const [gameMode, setGameMode] = useState<GameMode>('random');
  const [isAppLoading, setIsAppLoading] = useState(true);
  const [dbReady, setDbReady] = useState(false);
  const [sharedPuzzle, setSharedPuzzle] = useState<SharedPuzzle | null>(null);

  // Check for shared puzzle data on component mount
  useEffect(() => {
    const storedPuzzle = sessionStorage.getItem('sharedPuzzle');
    if (storedPuzzle) {
      try {
        const puzzle = JSON.parse(storedPuzzle);
        setSharedPuzzle(puzzle);
        setGameMode('shared');
        setGridSize(puzzle.grid_size as '2x2' | '3x3' | '4x4');
        // Clear the stored puzzle data
        sessionStorage.removeItem('sharedPuzzle');
      } catch (error) {
        console.error('Failed to parse shared puzzle data:', error);
        sessionStorage.removeItem('sharedPuzzle');
      }
    }
  }, []);

  // Update grid size when settings change (only if not overridden by user or shared puzzle)
  useEffect(() => {
    // Only apply default if user hasn't explicitly changed it and no shared puzzle is loaded
    // This prevents settings changes from overriding user's current selection or shared puzzle grid size
    if (gridSize === settings.defaultGridSize && !sharedPuzzle) {
      setGridSize(settings.defaultGridSize);
    }
  }, [settings.defaultGridSize, sharedPuzzle]);

  // Check database status on app load
  useEffect(() => {
    const checkAppReady = async () => {
      try {
        // Add timeout protection
        const timeoutPromise = new Promise<boolean>((_, reject) =>
          setTimeout(() => reject(new Error('Database check timeout')), 10000)
        );
        const checkPromise = isDatabasePopulated();
        
        const dbPopulated = await Promise.race([checkPromise, timeoutPromise]);
        setDbReady(dbPopulated);
      } catch (error) {
        console.error('Failed to check database status:', error);
        setDbReady(false); // Default to false on error
      } finally {
        setIsAppLoading(false);
      }
    };

    checkAppReady();
  }, []);

  // Show loading screen while checking database
  if (isAppLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Loading Pokédoku...</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Initializing puzzle database</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <Header />
      <main className="px-3 sm:px-4 py-6 sm:py-8">
        <div className="max-w-5xl mx-auto w-full">
        
        {/* Database Status Indicator (only show if database is not ready) */}
        {!dbReady && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-center">
            <p className="text-yellow-800 font-medium">
              ⚠️ Database not populated. Some features may be limited.
            </p>
          </div>
        )}

        {/* Game Mode Selector */}
        <div className="flex justify-center mb-6 sm:mb-8">
          <div className="rounded-lg sm:rounded-xl p-1 sm:p-2 shadow-lg flex" style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-secondary)',
            border: '1px solid',
            boxShadow: 'var(--shadow-lg)'
          }}>
            <button
              onClick={() => setGameMode('random')}
              disabled={gameMode === 'shared'}
              className={`px-4 py-2 sm:px-6 sm:py-3 rounded-md sm:rounded-lg text-xs sm:text-sm font-bold transition-all mx-0.5 sm:mx-1 flex items-center justify-center gap-2 flex-1 ${
                gameMode === 'random'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg transform scale-105'
                  : 'hover:transform hover:scale-102'
              } ${gameMode === 'shared' ? 'opacity-50 cursor-not-allowed' : ''}`}
              style={gameMode !== 'random' ? {
                color: 'var(--text-secondary)',
                backgroundColor: 'transparent'
              } : {}}
            >
              <Shuffle className="w-4 h-4" />
              Random Puzzle
            </button>
            <button
              onClick={() => setGameMode('daily')}
              disabled={gameMode === 'shared'}
              className={`px-4 py-2 sm:px-6 sm:py-3 rounded-md sm:rounded-lg text-xs sm:text-sm font-bold transition-all mx-0.5 sm:mx-1 flex items-center justify-center gap-2 flex-1 ${
                gameMode === 'daily'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg transform scale-105'
                  : 'hover:transform hover:scale-102'
              } ${gameMode === 'shared' ? 'opacity-50 cursor-not-allowed' : ''}`}
              style={gameMode !== 'daily' ? {
                color: 'var(--text-secondary)',
                backgroundColor: 'transparent'
              } : {}}
            >
              <Calendar className="w-4 h-4" />
              Daily Puzzle
            </button>
          </div>
        </div>

        {/* Grid Size Selector */}
        <div className="flex justify-center mb-6 sm:mb-8">
          <div className="rounded-lg sm:rounded-xl p-1 sm:p-2 shadow-lg" style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-secondary)',
            border: '1px solid',
            boxShadow: 'var(--shadow-lg)'
          }}>
            {(['2x2', '3x3', '4x4'] as const).map((size) => (
              <button
                key={size}
                onClick={() => setGridSize(size)}
                disabled={gameMode === 'shared'}
                className={`px-3 py-2 sm:px-6 sm:py-3 rounded-md sm:rounded-lg text-xs sm:text-sm font-bold transition-all mx-0.5 sm:mx-1 ${
                  gridSize === size
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg transform scale-105'
                    : 'hover:transform hover:scale-102'
                } ${gameMode === 'shared' ? 'opacity-50 cursor-not-allowed' : ''}`}
                style={gridSize !== size ? {
                  color: 'var(--text-secondary)',
                  backgroundColor: 'transparent'
                } : {}}
              >
                {size.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Puzzle Content */}
        <ErrorBoundary
          fallback={
            <div className="text-center p-8 bg-yellow-50 rounded-lg border border-yellow-200">
              <h3 className="text-lg font-bold text-yellow-800 mb-2">Game Temporarily Unavailable</h3>
              <p className="text-yellow-700 mb-4">The puzzle generator is experiencing issues. Please refresh the page.</p>
              <button
                onClick={() => window.location.reload()}
                className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
              >
                Refresh Page
              </button>
            </div>
          }
        >
          {/* Shared Puzzle Indicator */}
          {gameMode === 'shared' && sharedPuzzle && (
            <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg text-center">
              <p className="text-blue-800 dark:text-blue-200 font-medium">
                🎯 Playing Shared Puzzle: <strong>{sharedPuzzle.title}</strong>
              </p>
              {sharedPuzzle.description && (
                <p className="text-blue-600 dark:text-blue-300 text-sm mt-1">
                  {sharedPuzzle.description}
                </p>
              )}
            </div>
          )}
          
          {gameMode === 'random' ? (
            <PuzzleGrid size={gridSize} />
          ) : gameMode === 'daily' ? (
            <DailyPuzzleMode 
              gridSize={gridSize} 
              onBack={() => setGameMode('random')} 
            />
          ) : gameMode === 'shared' && sharedPuzzle ? (
            <PuzzleGrid 
              size={gridSize} 
              sharedPuzzle={sharedPuzzle}
              isSharedMode={true}
            />
          ) : (
            <PuzzleGrid size={gridSize} />
          )}
        </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}