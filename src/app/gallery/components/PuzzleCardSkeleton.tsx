import React from 'react';

export default function PuzzleCardSkeleton() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden animate-pulse">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-gray-300 dark:bg-gray-600 rounded"></div>
            <div className="w-20 h-4 bg-gray-300 dark:bg-gray-600 rounded"></div>
          </div>
          <div className="w-8 h-6 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-2 sm:mb-3">
          <div className="bg-gray-200 dark:bg-gray-600 rounded-lg py-1.5 sm:py-2 h-8"></div>
          <div className="bg-gray-200 dark:bg-gray-600 rounded-lg py-1.5 sm:py-2 h-8"></div>
        </div>
        
        {/* Additional stats row */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-2 sm:mb-3">
          <div className="bg-gray-200 dark:bg-gray-600 rounded-lg py-1.5 sm:py-2 h-8"></div>
          <div className="bg-gray-200 dark:bg-gray-600 rounded-lg py-1.5 sm:py-2 h-8"></div>
        </div>
        
        <div className="flex items-center gap-4 text-xs">
          <div className="w-8 h-3 bg-gray-300 dark:bg-gray-600 rounded"></div>
          <div className="w-1 h-3 bg-gray-300 dark:bg-gray-600 rounded"></div>
          <div className="w-12 h-3 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
      </div>

      {/* Mini Grid Preview Skeleton */}
      <div className="p-3 sm:p-4 pt-1 sm:pt-2">
        <div className="flex flex-col items-center">
          <div className="bg-gray-200 dark:bg-gray-600 rounded-lg p-2 sm:p-3 mb-2">
            <div className="grid grid-cols-3 gap-1 sm:gap-2">
              {Array.from({ length: 9 }).map((_, i) => (
                <div 
                  key={i} 
                  className="w-9 h-9 sm:w-11 sm:h-11 bg-gray-300 dark:bg-gray-500 rounded" 
                />
              ))}
            </div>
          </div>
          <div className="w-16 h-3 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
      </div>
    </div>
  );
}
