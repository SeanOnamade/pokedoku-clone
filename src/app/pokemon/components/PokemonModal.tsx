import React, { useState, useEffect, useRef } from 'react';
import { Pokemon } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { X, Crown, Sparkles, Star, Zap, Shield, Heart, Target, Activity, Wind } from 'lucide-react';

interface PokemonModalProps {
  pokemon: Pokemon;
  onClose: () => void;
}

export default function PokemonModal({ pokemon, onClose }: PokemonModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'stats' | 'constraints'>('overview');
  const modalRef = useRef<HTMLDivElement>(null);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  // Handle click outside
  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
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

  // Calculate base stat total
  const getBaseStatTotal = (): number => {
    return pokemon.base_stat_total || 
           (pokemon.stats.hp + pokemon.stats.attack + pokemon.stats.defense + 
            pokemon.stats.special_attack + pokemon.stats.special_defense + pokemon.stats.speed);
  };

  // Get stat color based on value
  const getStatColor = (value: number): string => {
    if (value >= 100) return 'bg-green-500';
    if (value >= 80) return 'bg-yellow-500';
    if (value >= 60) return 'bg-orange-500';
    return 'bg-red-500';
  };

  // Format height and weight
  const formatHeight = (decimeters: number): string => {
    const meters = Math.round(decimeters / 10 * 100) / 100; // Round to 2 decimal places
    const feet = Math.floor(meters * 3.28084);
    const inches = Math.round((meters * 3.28084 - feet) * 12);
    return `${meters}m (${feet}'${inches}")`;
  };

  const formatWeight = (hectograms: number): string => {
    const kg = Math.round(hectograms / 10 * 100) / 100; // Round to 2 decimal places
    const lbs = Math.round(kg * 2.20462);
    return `${kg}kg (${lbs} lbs)`;
  };

  // Get constraint matches for this Pokemon
  const getConstraintMatches = (): string[] => {
    const matches: string[] = [];
    
    // Type constraints
    pokemon.types.forEach(type => matches.push(type));
    
    // Generation and region
    matches.push(`Gen ${pokemon.generation}`);
    matches.push(pokemon.region);
    
    // Evolution stage
    matches.push(pokemon.evolution_stage);
    
    // Special categories
    if (pokemon.is_legendary) matches.push('Legendary');
    if (pokemon.is_mythical) matches.push('Mythical');
    if (pokemon.is_baby) matches.push('Baby');
    if (pokemon.is_starter) matches.push('Starter');
    if (pokemon.is_ultra_beast) matches.push('Ultra Beast');
    if (pokemon.is_fossil) matches.push('Fossil');
    
    // Stat-based constraints
    const baseStatTotal = getBaseStatTotal();
    if (baseStatTotal >= 600) matches.push('High BST (600+)');
    if (baseStatTotal >= 500) matches.push('Good BST (500+)');
    if (pokemon.stats.hp >= 100) matches.push('High HP (100+)');
    if (pokemon.stats.attack >= 100) matches.push('High Attack (100+)');
    if (pokemon.stats.defense >= 100) matches.push('High Defense (100+)');
    if (pokemon.stats.speed >= 100) matches.push('High Speed (100+)');
    
    return matches;
  };

  const constraintMatches = getConstraintMatches();

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={handleOverlayClick}
    >
      <div 
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pokemon-modal-title"
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden"
      >
        
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <img
                src={pokemon.sprite_url}
                alt={pokemon.name}
                className="w-20 h-20 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-mono text-gray-500 dark:text-gray-400">
                    #{pokemon.id.toString().padStart(4, '0')}
                  </span>
                  {pokemon.is_legendary && (
                    <Crown className="w-5 h-5 text-yellow-500" />
                  )}
                  {pokemon.is_mythical && (
                    <Sparkles className="w-5 h-5 text-purple-500" />
                  )}
                </div>
                                    <h2 id="pokemon-modal-title" className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                      {pokemon.name}
                    </h2>
                <div className="flex gap-2 mt-2">
                  {pokemon.types.map((type) => (
                    <Badge
                      key={type}
                      className={`${getConstraintColor(type)} text-white`}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="p-2"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="flex">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'stats', label: 'Stats' },
              { id: 'constraints', label: 'Puzzle Matches' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-96">
          
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    Basic Info
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Generation:</span>
                      <span>Gen {pokemon.generation}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Region:</span>
                      <span>{pokemon.region}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Evolution:</span>
                      <span>{pokemon.evolution_stage}</span>
                    </div>
                    {pokemon.color && pokemon.color !== 'unknown' && (
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Color:</span>
                        <span>{pokemon.color}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    Physical Traits
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Height:</span>
                      <span>{formatHeight(pokemon.height)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Weight:</span>
                      <span>{formatWeight(pokemon.weight)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Abilities */}
              <div>
                <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                  Abilities
                </h3>
                <div className="flex flex-wrap gap-2">
                  {pokemon.abilities.map((ability, index) => (
                    <Badge key={index} variant="outline">
                      {ability}
                    </Badge>
                  ))}
                  {pokemon.hidden_ability && (
                    <Badge variant="outline" className="border-purple-500 text-purple-600">
                      {pokemon.hidden_ability} (Hidden)
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Stats Tab */}
          {activeTab === 'stats' && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <div className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {getBaseStatTotal()}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Base Stat Total
                </div>
              </div>

              <div className="space-y-4">
                {[
                  { name: 'HP', value: pokemon.stats.hp, icon: Heart, color: 'text-red-500' },
                  { name: 'Attack', value: pokemon.stats.attack, icon: Target, color: 'text-orange-500' },
                  { name: 'Defense', value: pokemon.stats.defense, icon: Shield, color: 'text-blue-500' },
                  { name: 'Sp. Attack', value: pokemon.stats.special_attack, icon: Zap, color: 'text-purple-500' },
                  { name: 'Sp. Defense', value: pokemon.stats.special_defense, icon: Star, color: 'text-green-500' },
                  { name: 'Speed', value: pokemon.stats.speed, icon: Wind, color: 'text-yellow-500' }
                ].map((stat) => (
                  <div key={stat.name} className="flex items-center gap-4">
                    <div className="flex items-center gap-2 w-24">
                      <stat.icon className={`w-4 h-4 ${stat.color}`} />
                      <span className="text-sm font-medium">{stat.name}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${getStatColor(stat.value)}`}
                            style={{ width: `${Math.min((stat.value / 255) * 100, 100)}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-mono w-8 text-right">{stat.value}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Constraints Tab */}
          {activeTab === 'constraints' && (
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                This Pokémon can be used in puzzles with these constraints:
              </p>
              <div className="flex flex-wrap gap-2">
                {constraintMatches.map((constraint, index) => (
                  <Badge
                    key={index}
                    variant="outline"
                    className="text-xs"
                  >
                    {constraint}
                  </Badge>
                ))}
              </div>
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  💡 Tip: Use these constraint matches to help solve puzzles! This Pokémon satisfies {constraintMatches.length} different puzzle requirements.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
