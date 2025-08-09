import React, { useState } from 'react';
import { PuzzleCompletion } from '@/types/gallery';
import { getGradeColor } from '@/lib/scoring';
import { Calendar, Clock, Trophy, Target, Star, Grid3X3 } from 'lucide-react';
import MiniGridPreview from './MiniGridPreview';
import PuzzleModal from './PuzzleModal';

interface PuzzleCardProps {
  completion: PuzzleCompletion;
}

export default function PuzzleCard({ completion }: PuzzleCardProps) {
  const [showModal, setShowModal] = useState(false);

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
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Format relative date
  const getRelativeDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return formatDate(dateString);
  };

  return (
    <>
      <div 
        className="bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer border border-gray-200 dark:border-gray-700 overflow-hidden group hover:scale-[1.02]"
        onClick={() => setShowModal(true)}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {completion.puzzle_type === 'daily' ? (
                <Calendar className="w-4 h-4 text-blue-500" />
              ) : (
                <Grid3X3 className="w-4 h-4 text-purple-500" />
              )}
              <span className="text-sm font-medium capitalize text-gray-700 dark:text-gray-300">
                {completion.puzzle_type} Puzzle
              </span>
            </div>
            <div className={`px-2 py-1 rounded-md text-xs font-bold ${getGradeColor(completion.grade as any)}`}>
              {completion.grade}
            </div>
          </div>

          {/* Stats Grid - Now at the top */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-2 sm:mb-3">
            <div className="flex items-center justify-center gap-1 bg-gray-50 dark:bg-gray-600 rounded-lg py-1.5 sm:py-2">
              <Trophy className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-500" />
              <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">
                {completion.score.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-center gap-1 bg-gray-50 dark:bg-gray-600 rounded-lg py-1.5 sm:py-2">
              <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-blue-500" />
              <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">
                {formatTime(completion.completion_time)}
              </span>
            </div>
          </div>
          
          {/* Additional stats row */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-2 sm:mb-3">
            <div className="flex items-center justify-center gap-1 bg-gray-50 dark:bg-gray-600 rounded-lg py-1.5 sm:py-2">
              <Target className="w-3 h-3 sm:w-4 sm:h-4 text-red-500" />
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {completion.hints_used + completion.wrong_guesses} mistakes
              </span>
            </div>
            {completion.performance_percentage && (
              <div className="flex items-center justify-center gap-1 bg-gray-50 dark:bg-gray-600 rounded-lg py-1.5 sm:py-2">
                <Star className="w-3 h-3 sm:w-4 sm:h-4 text-purple-500" />
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {completion.performance_percentage}% perf
                </span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span>{completion.grid_size}</span>
            <span>•</span>
            <span>{getRelativeDate(completion.completed_at)}</span>
          </div>
        </div>

        {/* Mini Grid Preview - Now bigger and below stats */}
        <div className="p-3 sm:p-4 pt-1 sm:pt-2">
          <MiniGridPreview completion={completion} />
        </div>

        {/* Hover indicator */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
        </div>
      </div>

      {/* Detail Modal */}
      {showModal && (
        <PuzzleModal
          completion={completion}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}
