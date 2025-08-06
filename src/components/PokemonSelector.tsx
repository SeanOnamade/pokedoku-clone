'use client';

import { useState, useEffect } from 'react';
import { Pokemon } from '@/types';
import { pokeApiService } from '@/lib/pokeapi';
import { ConstraintEngine } from '@/lib/constraints';

interface PokemonSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (pokemon: Pokemon) => void;
  constraints: string[];
  onHintUsed?: () => void; // Callback to increment hint counter
}

export default function PokemonSelector({ 
  isOpen, 
  onClose, 
  onSelect, 
  constraints,
  onHintUsed
}: PokemonSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [revealedPokemon, setRevealedPokemon] = useState<Set<number>>(new Set()); // Track revealed hints

  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens - don't auto-load Pokemon
      setSearchQuery('');
      setSearchResults([]);
      setError('');
      setLoading(false);
    } else {
      // Clear revealed Pokemon when modal closes
      setRevealedPokemon(new Set());
    }
  }, [isOpen]);

  const getConstraintFilteredPokemon = async (): Promise<Pokemon[]> => {
    try {
      // Get a larger set of random Pokemon to filter from
      const allPokemon = await pokeApiService.getRandomPokemon(100);
      
      // Filter by constraints
      const constraintObjects = constraints.map(c => ConstraintEngine.stringToConstraint(c));
      const filtered = allPokemon.filter(p => 
        ConstraintEngine.validateMultipleConstraints(p, constraintObjects)
      );
      
      return filtered;
    } catch (error) {
      console.error('Error filtering Pokemon by constraints:', error);
      return [];
    }
  };

  const loadRandomPokemon = async () => {
    setLoading(true);
    try {
      const randomPokemon = await pokeApiService.getRandomPokemon(12);
      setSearchResults(randomPokemon);
    } catch (err) {
      setError('Failed to load Pokemon');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadRandomPokemon();
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const results = await pokeApiService.searchPokemon(searchQuery);
      if (results.length === 0) {
        // If no cached results, try to fetch by name/id
        try {
          const pokemonInput = isNaN(Number(searchQuery)) ? searchQuery.toLowerCase() : Number(searchQuery);
          const pokemon = await pokeApiService.fetchPokemon(pokemonInput);
          setSearchResults([pokemon]);
        } catch {
          setSearchResults([]);
          setError('No Pokemon found');
        }
      } else {
        setSearchResults(results);
      }
    } catch (err) {
      console.error('Search error:', err);
      setError('Search failed');
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePokemonSelect = (pokemon: Pokemon) => {
    onSelect(pokemon);
    onClose();
    setSearchQuery('');
  };

  const checkConstraints = (pokemon: Pokemon): boolean => {
    const constraintObjects = constraints.map(c => ConstraintEngine.stringToConstraint(c));
    const isValid = ConstraintEngine.validateMultipleConstraints(pokemon, constraintObjects);
    
    // Debug logging for specific problematic cases
    if (!isValid) {
      console.log(`[PokemonSelector] ❌ ${pokemon.name} doesn't match:`, {
        pokemonData: { types: pokemon.types, generation: pokemon.generation, region: pokemon.region },
        constraints: constraints,
        constraintObjects: constraintObjects
      });
      
      // Test each constraint individually for failed cases
      constraintObjects.forEach((constraint, index) => {
        const result = ConstraintEngine.validateConstraint(pokemon, constraint);
        console.log(`  ${constraints[index]}: ${result ? '✅' : '❌'}`);
      });
    }
    
    return isValid;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Select a Pokémon</h2>
            <button
              onClick={onClose}
              className="text-slate-500 hover:text-slate-700 text-xl"
            >
              ✕
            </button>
          </div>
          
          <div className="bg-blue-50 rounded-lg p-3 mb-3">
            <p className="text-sm text-slate-700 text-center mb-2">
              Select a Pokémon that matches both:
            </p>
            <div className="flex justify-center space-x-2">
              {constraints.map((constraint, index) => (
                <span key={index} className="bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                  {constraint}
                </span>
              ))}
            </div>
          </div>

          <div className="flex space-x-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search by name or ID..."
              className="flex-1 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-96">
          {error && (
            <div className="text-red-600 text-center py-4">{error}</div>
          )}

          {loading && !searchResults.length && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-2 text-slate-600">Loading Pokémon...</p>
            </div>
          )}

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {searchResults.map((pokemon) => {
              const meetsConstraints = checkConstraints(pokemon);
              const isRevealed = revealedPokemon.has(pokemon.id);
              
              return (
                                        <div
                          key={pokemon.id}
                          className={`
                            relative p-3 rounded-lg border text-center transition-all cursor-pointer
                            ${meetsConstraints 
                              ? 'border-green-300 bg-green-50 hover:bg-green-100 hover:shadow-md' 
                              : 'border-red-300 bg-red-50 opacity-60 cursor-not-allowed'
                            }
                          `}
                          onClick={() => meetsConstraints && handlePokemonSelect(pokemon)}
                        >
                          {pokemon.sprite_url && (
                            <img
                              src={pokemon.sprite_url}
                              alt={pokemon.name}
                              className="w-16 h-16 mx-auto mb-2 pointer-events-none"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          )}
                          <div className="text-sm font-medium capitalize pointer-events-none">
                            {pokemon.name}
                          </div>
                  
                  {/* Show details only if revealed */}
                  {isRevealed && (
                    <div className="mt-2">
                      <div className="text-xs text-slate-600 mb-1">
                        {pokemon.types.join(', ')}
                      </div>
                      <div className="text-xs text-slate-500">
                        {pokemon.region} • Gen {pokemon.generation}
                      </div>
                    </div>
                  )}
                  
                                            {/* Hint button - show only if not revealed */}
                          {!isRevealed && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setRevealedPokemon(prev => {
                                  const newSet = new Set(prev);
                                  newSet.add(pokemon.id);
                                  return newSet;
                                });
                                // Increment hint counter
                                if (onHintUsed) {
                                  onHintUsed();
                                }
                              }}
                              className="absolute top-1 right-1 bg-yellow-500 hover:bg-yellow-600 text-white text-xs px-2 py-1 rounded-full transition-colors"
                              title="Reveal Pokemon details"
                            >
                              💡
                            </button>
                          )}
                  
                  {!meetsConstraints && (
                    <div className="text-xs text-red-600 mt-1">
                      ❌ Doesn't match
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!loading && searchResults.length === 0 && !error && (
            <div className="text-center py-8 text-slate-600">
              No Pokémon found. Try a different search term.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-slate-50">
          <div className="text-xs text-slate-600 text-center">
            Tip: Only Pokémon that match your constraints will be selectable
          </div>
        </div>
      </div>
    </div>
  );
}