import React from 'react';
import { PuzzleCompletion } from '@/types/gallery';
import { Pokemon } from '@/types';

interface MiniGridPreviewProps {
  completion: PuzzleCompletion;
}

export default function MiniGridPreview({ completion }: MiniGridPreviewProps) {
  const gridDimension = parseInt(completion.grid_size.charAt(0));
  
  // Extract Pokemon data from completed grid
  const getGridData = () => {
    try {
      const gridData = completion.completed_grid;
      // Debug logging disabled for performance
      // console.log(`🔍 MiniGridPreview for ${completion.grid_size}:`, { gridData });
      
      if (!gridData || !Array.isArray(gridData)) {
        console.warn(`⚠️ Invalid grid data for ${completion.grid_size}, creating fallback`);
        return Array(gridDimension).fill(null).map(() => Array(gridDimension).fill(null));
      }
      
      // Ensure the grid matches expected dimensions
      if (gridData.length !== gridDimension || gridData[0]?.length !== gridDimension) {
        // Auto-fixing dimension mismatch (likely from old puzzle data)
        // console.warn(`Grid dimension mismatch for ${completion.grid_size}`);
        // Resize grid to match expected dimensions
        const resizedGrid = Array(gridDimension).fill(null).map((_, row) =>
          Array(gridDimension).fill(null).map((_, col) => 
            gridData[row]?.[col] || { pokemon: null, isSelected: false }
          )
        );
        return resizedGrid;
      }
      
      return gridData;
    } catch (error) {
      console.error('Error parsing grid data:', error);
      return Array(gridDimension).fill(null).map(() => Array(gridDimension).fill(null));
    }
  };

  const grid = getGridData();

  // Cell size based on grid dimension - Bigger for gallery cards!
  const getCellSize = () => {
    switch (completion.grid_size) {
      case '2x2': return 'w-12 h-12 sm:w-14 sm:h-14';
      case '3x3': return 'w-9 h-9 sm:w-11 sm:h-11';
      case '4x4': return 'w-7 h-7 sm:w-9 sm:h-9';
      default: return 'w-9 h-9 sm:w-11 sm:h-11';
    }
  };

  const cellSize = getCellSize();

  return (
    <div className="flex flex-col items-center">
      {/* Mini Grid */}
      <div 
        className="grid gap-1 sm:gap-2 p-2 sm:p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
        style={{ 
          gridTemplateColumns: `repeat(${gridDimension}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${gridDimension}, minmax(0, 1fr))`
        }}
      >
        {grid.map((row: any[], rowIndex: number) =>
          row.map((cell: any, colIndex: number) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`
                ${cellSize} 
                border border-gray-300 dark:border-gray-600 
                rounded bg-white dark:bg-gray-800 
                flex items-center justify-center 
                overflow-hidden
                relative
              `}
            >
              {cell?.pokemon ? (
                <>
                  {/* Pokemon Sprite */}
                  {cell.pokemon.sprite_url ? (
                    <img
                      src={cell.pokemon.sprite_url}
                      alt={cell.pokemon.name}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    /* Fallback to name initial */
                    <span className="text-xs font-bold text-gray-600 dark:text-gray-300">
                      {cell.pokemon.name?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                  )}
                </>
              ) : (
                /* Empty cell */
                <div className="w-full h-full bg-gray-100 dark:bg-gray-600 rounded flex items-center justify-center">
                  <span className="text-xs text-gray-400">?</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Grid size label */}
      <div className="text-xs text-gray-500 dark:text-gray-400 mt-2 font-medium">
        {completion.grid_size.toUpperCase()} Grid
      </div>
    </div>
  );
}
