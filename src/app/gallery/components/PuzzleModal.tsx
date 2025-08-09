import React from 'react';
import { PuzzleCompletion } from '@/types/gallery';
import { getGradeColor } from '@/lib/scoring';
import { X, Calendar, Clock, Trophy, Target, Star, Grid3X3, Zap, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PuzzleModalProps {
  completion: PuzzleCompletion;
  onClose: () => void;
}

export default function PuzzleModal({ completion, onClose }: PuzzleModalProps) {
  const gridDimension = parseInt(completion.grid_size.charAt(0));

  // Format completion time
  const formatTime = (milliseconds: number) => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (minutes > 0) {
      return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    } else {
      return `${remainingSeconds}s`;
    }
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Extract grid and constraint data
  const getGridData = () => {
    try {
      return completion.completed_grid || Array(gridDimension).fill(null).map(() => Array(gridDimension).fill(null));
    } catch (error) {
      console.error('Error parsing grid data:', error);
      return Array(gridDimension).fill(null).map(() => Array(gridDimension).fill(null));
    }
  };

  const getConstraints = () => {
    try {
      return {
        rows: completion.row_constraints || [],
        columns: completion.column_constraints || []
      };
    } catch (error) {
      console.error('Error parsing constraints:', error);
      return { rows: [], columns: [] };
    }
  };

  const grid = getGridData();
  const constraints = getConstraints();

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg sm:rounded-2xl shadow-2xl w-[90vw] sm:max-w-2xl sm:w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-green-500 text-white p-3 sm:p-6 rounded-t-lg sm:rounded-t-2xl relative">
          <button 
            onClick={onClose}
            className="absolute top-2 right-2 sm:top-4 sm:right-4 w-6 h-6 sm:w-8 sm:h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors"
          >
            <X className="w-3 h-3 sm:w-4 sm:h-4" />
          </button>
          
          <div className="flex items-center gap-2 sm:gap-3 mb-2">
            {completion.puzzle_type === 'daily' ? (
              <Calendar className="w-4 h-4 sm:w-6 sm:h-6" />
            ) : (
              <Grid3X3 className="w-4 h-4 sm:w-6 sm:h-6" />
            )}
            <h2 className="text-lg sm:text-2xl font-bold capitalize">
              {completion.puzzle_type} Puzzle
            </h2>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="text-sm sm:text-lg opacity-90">
              {completion.grid_size.toUpperCase()} • {formatDate(completion.completed_at)}
            </div>
            <div className={`px-2 py-1 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl font-bold text-sm sm:text-lg ${getGradeColor(completion.grade as any)}`}>
              Grade: {completion.grade}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
          {/* Completed Grid */}
          <div className="text-center">
            <h3 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-white mb-3 sm:mb-4">
              Completed Puzzle
            </h3>
            
            <div className="inline-block bg-gray-50 dark:bg-gray-700 p-2 sm:p-4 rounded-lg">
              {/* Column constraints */}
              <div 
                className="grid mb-2 gap-1"
                style={{ gridTemplateColumns: `auto repeat(${gridDimension}, 1fr)` }}
              >
                <div></div>
                {constraints.columns.map((constraint: any, index: number) => (
                  <div 
                    key={index}
                    className="text-xs font-medium text-center p-1 sm:p-2 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded"
                  >
                    {constraint?.value || constraint}
                  </div>
                ))}
              </div>

              {/* Grid with row constraints */}
              <div 
                className="grid gap-1"
                style={{ gridTemplateColumns: `auto repeat(${gridDimension}, 1fr)` }}
              >
                {grid.map((row: any[], rowIndex: number) => (
                  <React.Fragment key={rowIndex}>
                    {/* Row constraint */}
                    <div className="text-xs font-medium flex items-center justify-center p-1 sm:p-2 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded mr-1">
                      {constraints.rows[rowIndex]?.value || constraints.rows[rowIndex] || `Row ${rowIndex + 1}`}
                    </div>
                    
                    {/* Grid cells */}
                    {row.map((cell: any, colIndex: number) => (
                      <div
                        key={colIndex}
                        className="w-12 h-12 sm:w-16 sm:h-16 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 flex flex-col items-center justify-center p-1"
                      >
                        {cell?.pokemon ? (
                          <>
                            {cell.pokemon.sprite_url && (
                              <img
                                src={cell.pokemon.sprite_url}
                                alt={cell.pokemon.name}
                                className="w-6 h-6 sm:w-8 sm:h-8 object-contain"
                                loading="lazy"
                              />
                            )}
                                                    <span className="text-xs sm:text-sm font-semibold text-center leading-tight mt-1 truncate w-full px-0.5 text-gray-800 dark:text-white">
                          {cell.pokemon.name}
                        </span>
                          </>
                        ) : (
                          <div className="w-full h-full bg-gray-100 dark:bg-gray-600 rounded flex items-center justify-center">
                            <span className="text-xs text-gray-400">Empty</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-gray-50 dark:bg-gray-700 p-3 sm:p-4 rounded-lg text-center">
              <Trophy className="w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-2 text-yellow-500" />
              <div className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                {completion.score.toLocaleString()}
              </div>
              <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                Points
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-700 p-3 sm:p-4 rounded-lg text-center">
              <Clock className="w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-2 text-blue-500" />
              <div className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                {formatTime(completion.completion_time)}
              </div>
              <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                Time
              </div>
            </div>
            
            <div className="bg-gray-50 dark:bg-gray-700 p-3 sm:p-4 rounded-lg text-center">
              <Target className="w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-2 text-red-500" />
              <div className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                {completion.hints_used + completion.wrong_guesses}
              </div>
              <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                Mistakes
              </div>
            </div>
            
            {completion.performance_percentage && (
              <div className="bg-gray-50 dark:bg-gray-700 p-3 sm:p-4 rounded-lg text-center">
                <Star className="w-5 h-5 sm:w-6 sm:h-6 mx-auto mb-2 text-purple-500" />
                <div className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">
                  {completion.performance_percentage}%
                </div>
                <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                  Performance
                </div>
              </div>
            )}
          </div>

          {/* Detailed Breakdown */}
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-800 dark:text-white mb-3">Performance Breakdown</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-300">Hints Used:</span>
                <span className="font-medium text-gray-800 dark:text-white">{completion.hints_used}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-300">Wrong Guesses:</span>
                <span className="font-medium text-gray-800 dark:text-white">{completion.wrong_guesses}</span>
              </div>
              {completion.difficulty_score && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-300">Puzzle Difficulty:</span>
                  <span className="font-medium text-gray-800 dark:text-white">
                    {Math.round(completion.difficulty_score * 100)}%
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-300">Puzzle Type:</span>
                <span className="font-medium text-gray-800 dark:text-white capitalize">
                  {completion.puzzle_type}
                </span>
              </div>
            </div>
          </div>

          {/* Coming Soon Section */}
          <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-5 h-5 text-blue-500" />
              <span className="font-semibold text-blue-800 dark:text-blue-200">Coming Soon</span>
            </div>
            <p className="text-sm text-blue-700 dark:text-blue-300">
              Replay this exact puzzle with the same constraints • Share puzzle with friends • Export puzzle image
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
