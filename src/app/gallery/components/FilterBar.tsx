import React from 'react';
import { GalleryFilters } from '@/types/gallery';
import { Button } from '@/components/ui/button';
import { Filter, Calendar, Grid3X3, Trophy, X } from 'lucide-react';

interface FilterBarProps {
  filters: GalleryFilters;
  onFiltersChange: (filters: GalleryFilters) => void;
}

export default function FilterBar({ filters, onFiltersChange }: FilterBarProps) {
  // Quick filter presets
  const quickFilters = [
    { label: 'All Puzzles', filters: {} },
    { label: 'Daily Only', filters: { puzzleType: 'daily' as const } },
    { label: 'Random Only', filters: { puzzleType: 'random' as const } },
    { label: 'This Week', filters: { 
      dateRange: {
        from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        to: new Date()
      }
    }},
    { label: 'S+ Grades', filters: { grade: 'S+' as const } },
    { label: '3x3 Grids', filters: { gridSize: '3x3' as const } },
  ];

  // Check if any filters are active
  const hasActiveFilters = Object.keys(filters).some(key => {
    const value = filters[key as keyof GalleryFilters];
    return value !== undefined && value !== 'all';
  });

  // Clear all filters
  const clearFilters = () => {
    onFiltersChange({});
  };

  // Apply quick filter
  const applyQuickFilter = (newFilters: GalleryFilters) => {
    onFiltersChange(newFilters);
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-8 border border-gray-200 dark:border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            Filter Puzzles
          </h3>
        </div>
        
        {hasActiveFilters && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilters}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            <X className="w-4 h-4" />
            Clear Filters
          </Button>
        )}
      </div>

      {/* Quick Filters */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
        {quickFilters.map((quickFilter, index) => {
          const isActive = JSON.stringify(filters) === JSON.stringify(quickFilter.filters);
          
          return (
            <Button
              key={index}
              variant={isActive ? "default" : "outline"}
              size="sm"
              onClick={() => applyQuickFilter(quickFilter.filters)}
              className={`
                justify-start text-sm font-medium transition-all
                ${isActive 
                  ? 'bg-blue-500 text-white shadow-md' 
                  : 'bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                }
              `}
            >
              {/* Icon based on filter type */}
              {quickFilter.label.includes('Daily') && <Calendar className="w-3 h-3 mr-1" />}
              {quickFilter.label.includes('Random') && <Grid3X3 className="w-3 h-3 mr-1" />}
              {quickFilter.label.includes('S+') && <Trophy className="w-3 h-3 mr-1" />}
              {quickFilter.label.includes('3x3') && <Grid3X3 className="w-3 h-3 mr-1" />}
              
              {quickFilter.label}
            </Button>
          );
        })}
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
            <span className="font-medium">Active filters:</span>
            <div className="flex flex-wrap gap-2">
              {filters.puzzleType && filters.puzzleType !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-md text-xs">
                  <Calendar className="w-3 h-3" />
                  {filters.puzzleType} puzzles
                </span>
              )}
              {filters.gridSize && filters.gridSize !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 rounded-md text-xs">
                  <Grid3X3 className="w-3 h-3" />
                  {filters.gridSize} grids
                </span>
              )}
              {filters.grade && filters.grade !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 rounded-md text-xs">
                  <Trophy className="w-3 h-3" />
                  {filters.grade} grades
                </span>
              )}
              {filters.dateRange && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-md text-xs">
                  <Calendar className="w-3 h-3" />
                  Custom date range
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
