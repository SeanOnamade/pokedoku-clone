import React, { useState } from 'react';
import { PokemonFilters } from '../page';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Filter, X, ChevronDown, SortAsc, SortDesc } from 'lucide-react';
import { getPokemonTypeColors } from '@/lib/pokemonTypeColors';

interface PokemonFiltersProps {
  filters: PokemonFilters;
  onFiltersChange: (filters: Partial<PokemonFilters>) => void;
  totalCount: number;
}

export default function PokemonFiltersComponent({ filters, onFiltersChange, totalCount }: PokemonFiltersProps) {
  const [showFilters, setShowFilters] = useState(false);

  // Filter options
  const typeOptions = [
    'Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison',
    'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'
  ];

  const generationOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  const regionOptions = [
    'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Hisui', 'Paldea'
  ];

  const evolutionStageOptions = ['Basic', 'First', 'Second', 'Final'];

  const sortOptions = [
    { value: 'id', label: 'Pokédex Number' },
    { value: 'name', label: 'Name' },
    { value: 'generation', label: 'Generation' },
    { value: 'base_stat_total', label: 'Base Stat Total' }
  ];

  // Handle multi-select changes
  const handleMultiSelectChange = (
    key: 'types' | 'generations' | 'regions' | 'evolutionStages',
    value: string | number,
    checked: boolean
  ) => {
    const currentValues = filters[key] || [];
    const newValues = checked
      ? [...currentValues, value]
      : currentValues.filter(v => v !== value);
    
    onFiltersChange({ [key]: newValues.length > 0 ? newValues : undefined });
  };

  // Handle boolean filter changes
  const handleBooleanChange = (key: 'isLegendary' | 'isMythical', checked: boolean) => {
    onFiltersChange({ [key]: checked ? true : undefined });
  };

  // Handle sort changes
  const handleSortChange = (sortBy: string) => {
    onFiltersChange({ sortBy: sortBy as any });
  };

  const handleSortOrderChange = () => {
    const newOrder = filters.sortOrder === 'asc' ? 'desc' : 'asc';
    onFiltersChange({ sortOrder: newOrder });
  };

  // Clear all filters
  const clearAllFilters = () => {
    onFiltersChange({
      types: undefined,
      generations: undefined,
      regions: undefined,
      evolutionStages: undefined,
      isLegendary: undefined,
      isMythical: undefined,
      sortBy: 'name',
      sortOrder: 'asc'
    });
  };

  // Check if any filters are active
  const hasActiveFilters = Boolean(
    filters.types?.length ||
    filters.generations?.length ||
    filters.regions?.length ||
    filters.evolutionStages?.length ||
    filters.isLegendary ||
    filters.isMythical
  );

  return (
    <div className="space-y-4">
      {/* Filter Toggle and Sort */}
      <div className="flex items-center gap-4 flex-wrap justify-center">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2"
        >
          <Filter className="w-4 h-4" />
          Filters
          {hasActiveFilters && (
            <Badge variant="secondary" className="ml-1 px-1.5 py-0.5 text-xs">
              {(filters.types?.length || 0) + 
               (filters.generations?.length || 0) + 
               (filters.regions?.length || 0) + 
               (filters.evolutionStages?.length || 0) +
               (filters.isLegendary ? 1 : 0) +
               (filters.isMythical ? 1 : 0)}
            </Badge>
          )}
        </Button>

        {/* Sort Controls */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-400">Sort by:</span>
          <select
            value={filters.sortBy || 'name'}
            onChange={(e) => handleSortChange(e.target.value)}
            className="text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 
                     bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          >
            {sortOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSortOrderChange}
            className="p-2"
          >
            {filters.sortOrder === 'desc' ? (
              <SortDesc className="w-4 h-4" />
            ) : (
              <SortAsc className="w-4 h-4" />
            )}
          </Button>
        </div>

                 {/* Results Count */}
         <div className="text-sm text-gray-600 dark:text-gray-400">
           {totalCount.toLocaleString()} Pokémon
         </div>
      </div>

             {/* Filter Panel */}
       {showFilters && (
         <div className="w-full max-w-4xl mx-auto">
           <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-6">
          
          {/* Types Filter */}
          <div>
            <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
              Types
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {typeOptions.map(type => {
                const isSelected = filters.types?.includes(type) || false;
                return (
                  <button
                    key={type}
                    onClick={() => handleMultiSelectChange('types', type, !isSelected)}
                    className={`transition-all transform ${isSelected ? 'scale-105 ring-2 ring-offset-2 ring-blue-400 shadow-lg' : 'opacity-70 hover:opacity-100 hover:scale-102'}`}
                  >
                    <Badge
                      variant={type.toLowerCase() as any}
                      className={`cursor-pointer px-4 py-2 text-sm font-bold ${isSelected ? 'shadow-md' : ''}`}
                    >
                      {type}
                    </Badge>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Generations Filter */}
          <div>
            <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
              Generations
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
              {generationOptions.map(gen => (
                <label key={gen} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.generations?.includes(gen) || false}
                    onChange={(e) => handleMultiSelectChange('generations', gen, e.target.checked)}
                    className="rounded"
                  />
                  <span>Gen {gen}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Regions Filter */}
          <div>
            <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
              Regions
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {regionOptions.map(region => (
                <label key={region} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.regions?.includes(region) || false}
                    onChange={(e) => handleMultiSelectChange('regions', region, e.target.checked)}
                    className="rounded"
                  />
                  <span>{region}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Evolution Stages Filter */}
          <div>
            <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
              Evolution Stages
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {evolutionStageOptions.map(stage => (
                <label key={stage} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.evolutionStages?.includes(stage) || false}
                    onChange={(e) => handleMultiSelectChange('evolutionStages', stage, e.target.checked)}
                    className="rounded"
                  />
                  <span>{stage}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Special Categories */}
          <div>
            <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
              Special Categories
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={filters.isLegendary || false}
                  onChange={(e) => handleBooleanChange('isLegendary', e.target.checked)}
                  className="rounded"
                />
                <span>Legendary</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={filters.isMythical || false}
                  onChange={(e) => handleBooleanChange('isMythical', e.target.checked)}
                  className="rounded"
                />
                <span>Mythical</span>
              </label>
            </div>
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <Button
                variant="outline"
                size="sm"
                onClick={clearAllFilters}
                className="flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Clear All Filters
              </Button>
            </div>
                     )}
           </div>
         </div>
       )}
    </div>
  );
}
