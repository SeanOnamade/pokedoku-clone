import React from 'react';
import { Pokemon } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Star, Crown, Sparkles } from 'lucide-react';

interface PokemonCardProps {
  pokemon: Pokemon;
  viewMode: 'grid' | 'list';
  onClick: () => void;
}

export default function PokemonCard({ pokemon, viewMode, onClick }: PokemonCardProps) {
  // Handle keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  };
  // Get constraint color using the same function as puzzle constraints
  const getConstraintColor = (constraint: string): string => {
    // Handle undefined/null constraints
    if (!constraint || typeof constraint !== 'string') {
      return 'bg-gray-500';
    }
    
    // Simple hash function to assign colors consistently (same as puzzle)
    const hash = constraint.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    const colors = [
      'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-purple-500', 
      'bg-yellow-500', 'bg-pink-500', 'bg-indigo-500', 'bg-cyan-500',
      'bg-orange-500', 'bg-teal-500', 'bg-lime-500', 'bg-rose-500'
    ];
    
    return colors[Math.abs(hash) % colors.length];
  };

  // Format Pokemon number with leading zeros
  const formatPokemonNumber = (id: number): string => {
    return `#${id.toString().padStart(4, '0')}`;
  };

  // Calculate base stat total if not provided
  const getBaseStatTotal = (): number => {
    if (pokemon.base_stat_total !== undefined) {
      return pokemon.base_stat_total;
    }
    
    // Fallback to sum of individual stats if available
    if (pokemon.stats) {
      return pokemon.stats.hp + pokemon.stats.attack + pokemon.stats.defense + 
             pokemon.stats.special_attack + pokemon.stats.special_defense + pokemon.stats.speed;
    }
    
    // Default fallback
    return 0;
  };

  if (viewMode === 'list') {
    return (
      <div
        onClick={onClick}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="button"
        aria-label={`View details for ${pokemon.name}`}
        className="flex items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 
                   hover:shadow-md hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-200 cursor-pointer group"
      >
        {/* Pokemon Image */}
        <div className="w-16 h-16 flex-shrink-0 mr-4">
          <img
            src={pokemon.sprite_url}
            alt={pokemon.name}
            className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-200"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>

        {/* Pokemon Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-mono text-gray-500 dark:text-gray-400">
              {formatPokemonNumber(pokemon.id)}
            </span>
            <h3 className="text-lg font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              {pokemon.name}
            </h3>
            {pokemon.is_legendary && (
              <Crown className="w-4 h-4 text-yellow-500" />
            )}
            {pokemon.is_mythical && (
              <Sparkles className="w-4 h-4 text-purple-500" />
            )}
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <div className="flex gap-1">
              {pokemon.types.map((type) => (
                <Badge
                  key={type}
                  className={`${getConstraintColor(type)} text-white text-xs px-2 py-1`}
                >
                  {type}
                </Badge>
              ))}
            </div>
            <span>Gen {pokemon.generation}</span>
            <span>{pokemon.region}</span>
            <span>{pokemon.evolution_stage}</span>
            <span>BST: {getBaseStatTotal()}</span>
          </div>
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${pokemon.name}`}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 
                 hover:shadow-lg hover:border-blue-300 dark:hover:border-blue-600 hover:-translate-y-1 
                 transition-all duration-200 cursor-pointer group overflow-hidden"
    >
      {/* Pokemon Image */}
      <div className="aspect-square p-4 flex items-center justify-center bg-gray-50 dark:bg-gray-700">
        <img
          src={pokemon.sprite_url}
          alt={pokemon.name}
          className="w-20 h-20 object-contain group-hover:scale-110 transition-transform duration-200"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>

      {/* Pokemon Info */}
      <div className="p-3">
        {/* Number and Special Icons */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
            {formatPokemonNumber(pokemon.id)}
          </span>
          <div className="flex gap-1">
            {pokemon.is_legendary && (
              <Crown className="w-3 h-3 text-yellow-500" />
            )}
            {pokemon.is_mythical && (
              <Sparkles className="w-3 h-3 text-purple-500" />
            )}
          </div>
        </div>

        {/* Name */}
        <h3 className="font-semibold text-sm mb-2 truncate" style={{ color: 'var(--text-primary)' }}>
          {pokemon.name}
        </h3>

        {/* Types */}
        <div className="flex gap-1 mb-2">
          {pokemon.types.map((type) => (
            <Badge
              key={type}
              className={`${getConstraintColor(type)} text-white text-xs px-1.5 py-0.5`}
            >
              {type}
            </Badge>
          ))}
        </div>

        {/* Additional Info */}
        <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
          <div>Gen {pokemon.generation} • {pokemon.region}</div>
          <div>{pokemon.evolution_stage} • BST: {getBaseStatTotal()}</div>
        </div>
      </div>
    </div>
  );
}
