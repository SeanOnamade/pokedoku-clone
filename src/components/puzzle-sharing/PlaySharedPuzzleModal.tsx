'use client';

import { useState } from 'react';
import { X, Play, Search, Loader2 } from 'lucide-react';
import { PuzzleSharingService, SharedPuzzle } from '../../lib/puzzleSharing';

interface PlaySharedPuzzleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlayPuzzle: (puzzle: SharedPuzzle) => void;
}

export default function PlaySharedPuzzleModal({ isOpen, onClose, onPlayPuzzle }: PlaySharedPuzzleModalProps) {
  const [shareCode, setShareCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [puzzle, setPuzzle] = useState<SharedPuzzle | null>(null);
  const [error, setError] = useState('');

  const handleLookupPuzzle = async () => {
    if (!shareCode.trim()) {
      setError('Please enter a share code');
      return;
    }

    setIsLoading(true);
    setError('');
    setPuzzle(null);

    try {
      const foundPuzzle = await PuzzleSharingService.getSharedPuzzleByCode(shareCode.trim());
      if (foundPuzzle) {
        setPuzzle(foundPuzzle);
      } else {
        setError('Puzzle not found. Please check the share code and try again.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to lookup puzzle');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayPuzzle = () => {
    if (puzzle) {
      onPlayPuzzle(puzzle);
      handleClose();
    }
  };

  const handleClose = () => {
    setShareCode('');
    setPuzzle(null);
    setError('');
    onClose();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading) {
      handleLookupPuzzle();
    }
  };

  const formatShareCode = (value: string) => {
    // Auto-format to uppercase and limit to 8 characters
    return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  };

  const handleShareCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatShareCode(e.target.value);
    setShareCode(formatted);
    if (puzzle && formatted !== puzzle.share_code) {
      setPuzzle(null);
    }
    if (error) setError('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-md">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Play className="w-5 h-5" />
            Play Shared Puzzle
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4">
            <label htmlFor="shareCode" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Enter Share Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                id="shareCode"
                value={shareCode}
                onChange={handleShareCodeChange}
                onKeyPress={handleKeyPress}
                placeholder="ABC12345"
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white font-mono text-center text-lg tracking-wider"
                maxLength={8}
              />
              <button
                onClick={handleLookupPuzzle}
                disabled={isLoading || !shareCode.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                {isLoading ? 'Looking...' : 'Find'}
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Enter the 8-character share code provided by the puzzle creator
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
              <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
            </div>
          )}

          {puzzle && (
            <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{puzzle.title}</h3>
              {puzzle.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{puzzle.description}</p>
              )}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Grid Size:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">{puzzle.grid_size}</span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Play Count:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">{puzzle.play_count}</span>
                </div>
                {puzzle.difficulty_score && (
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">Difficulty:</span>
                    <span className="ml-2 font-medium text-gray-900 dark:text-white">
                      {Math.round(puzzle.difficulty_score * 10) / 10}/10
                    </span>
                  </div>
                )}
                {puzzle.total_ratings > 0 && (
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">Rating:</span>
                    <span className="ml-2 font-medium text-gray-900 dark:text-white">
                      ⭐ {Math.round(puzzle.average_rating * 10) / 10} ({puzzle.total_ratings})
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-800">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Created by Anonymous
                </span>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleClose}
              className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              onClick={handlePlayPuzzle}
              disabled={!puzzle}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              Play Puzzle
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
