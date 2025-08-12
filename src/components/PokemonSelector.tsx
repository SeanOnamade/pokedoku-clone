'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Pokemon } from '@/types';
import { pokeApiService } from '@/lib/pokeapi';
import { ConstraintEngine } from '@/lib/constraints';
import { searchPokemon, isDatabasePopulated, getAllPokemon, convertSupabasePokemonToPokemon } from '@/lib/supabase';
import { useDebounceCallback } from '@/hooks/useDebounce';
import { useSettings } from '@/contexts/SettingsContext';
// import OptimizedPokemonImage from './OptimizedPokemonImage'; // Disabled for now

interface PokemonSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (pokemon: Pokemon, isCorrect?: boolean) => void;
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
  const { settings } = useSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(false);
  const [useSupabase, setUseSupabase] = useState(false);
  const [allPokemon, setAllPokemon] = useState<Pokemon[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Check if Supabase database is available (but don't load all Pokemon upfront)
  useEffect(() => {
    const checkDatabase = async () => {
      // Only check database when the selector is actually open
      if (!isOpen) return;
      
      const isPopulated = await isDatabasePopulated();
      setUseSupabase(isPopulated);
      
      if (isPopulated) {
        console.log('🚀 Using Supabase for enhanced Pokemon search!');
        // Note: Pokemon data will be loaded on-demand for searches to improve performance
      }
    };
    checkDatabase();
  }, [isOpen]); // Add isOpen as dependency

  const [error, setError] = useState('');
  const [revealedPokemon, setRevealedPokemon] = useState<Set<number>>(new Set()); // Track revealed hints

  // Clear search when component opens/closes - consolidated effect
  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens - don't auto-load Pokemon
      setSearchQuery('');
      setSearchResults([]);
      setError('');
      setLoading(false);
      
      // Auto-focus the search input on desktop (not mobile to avoid virtual keyboard)
      setTimeout(() => {
        if (searchInputRef.current && window.innerWidth >= 768) {
          searchInputRef.current.focus();
        }
      }, 100); // Small delay to ensure modal is fully rendered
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

  // Debounced search function that performs fuzzy search
  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      console.log('🔍 Fuzzy searching for Pokemon:', query);
      
      let results: Pokemon[] = [];
      
      if (useSupabase && allPokemon.length > 0) {
        // Use client-side fuzzy search with cached Supabase data (no timeout needed - should be instant)
        const { enhancedPokemonSearch } = await import('@/lib/fuzzySearch');
        results = await enhancedPokemonSearch(allPokemon, query, 8);
        console.log(`⚡ Fuzzy search found ${results.length} Pokemon instantly!`);
      } else if (useSupabase) {
        // Load Pokemon data on-demand if not already loaded
        if (allPokemon.length === 0) {
          try {
            const supabasePokemon = await getAllPokemon();
            const convertedPokemon: Pokemon[] = supabasePokemon.map(convertSupabasePokemonToPokemon);
            setAllPokemon(convertedPokemon);
            console.log(`⚡ Loaded ${convertedPokemon.length} Pokemon for search (on-demand)`);
            
            // Now use fuzzy search with the loaded data
            const { enhancedPokemonSearch } = await import('@/lib/fuzzySearch');
            results = await enhancedPokemonSearch(convertedPokemon, query, 8);
            console.log(`⚡ Fuzzy search found ${results.length} Pokemon!`);
          } catch (error) {
            console.error('Failed to load Pokemon data on-demand:', error);
            // Fallback to direct Supabase search
            const supabaseResults = await searchPokemon(query, 8);
            results = supabaseResults.map(convertSupabasePokemonToPokemon);
            console.log(`🔄 Supabase fallback found ${results.length} Pokemon`);
          }
        } else {
          // Use already loaded data for fuzzy search
          const { enhancedPokemonSearch } = await import('@/lib/fuzzySearch');
          results = await enhancedPokemonSearch(allPokemon, query, 8);
          console.log(`⚡ Fuzzy search found ${results.length} Pokemon!`);
        }
      } else {
        // Final fallback to PokeAPI
        try {
          results = await pokeApiService.searchPokemon(query);
        } catch (fetchError) {
          console.log('PokeAPI search failed:', fetchError);
          results = [];
        }
        console.log(`🌐 PokeAPI found ${results.length} Pokemon`);
      }

      if (results.length === 0) {
        setSearchResults([]);
        setError(`No Pokemon found for "${query}". Try different spelling or partial names like "te" for Tentacool, Tepig, etc.`);
      } else {
        setSearchResults(results.slice(0, 8)); // Limit to 8 results as requested
        console.log(`Found ${results.length} matches for "${query}"`);
      }
    } catch (error) {
      console.error('Search failed:', error);
      setError('Search failed. Please try again.');
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }, [useSupabase, allPokemon]);

  // Create debounced version with 1-second delay
  const debouncedSearch = useDebounceCallback(performSearch, 1000);

  // Handle immediate search input changes
  const handleSearch = useCallback(() => {
    if (!searchQuery.trim()) {
      loadRandomPokemon();
      return;
    }
    
    setLoading(true); // Show loading immediately
    debouncedSearch(searchQuery);
  }, [searchQuery, debouncedSearch]);

  const generateSearchVariants = (query: string): string[] => {
    const variants: string[] = [];
    
    // Original query
    variants.push(query);
    
    // Remove common prefixes/suffixes for regional forms
    const regionalPrefixes = ['galarian', 'alolan', 'hisuian', 'paldean', 'galar', 'alola', 'hisui', 'paldea'];
    const baseName = regionalPrefixes.reduce((name, prefix) => {
      return name.replace(new RegExp(`^${prefix}\\s*`, 'i'), '').replace(new RegExp(`\\s*${prefix}$`, 'i'), '');
    }, query);
    
    if (baseName !== query) {
      variants.push(baseName);
    }
    
    // Add regional variants if searching for base Pokemon
    if (!regionalPrefixes.some(prefix => query.includes(prefix))) {
      regionalPrefixes.forEach(prefix => {
        variants.push(`${prefix} ${query}`);
        variants.push(`${query} ${prefix}`);
        variants.push(`${query}-${prefix}`); // Handle forms like "samurott-hisui"
      });
    }
    
    // Use fuzzy matching for common Pokemon names
    const commonPokemonNames = [
      'bulbasaur', 'charmander', 'squirtle', 'pikachu', 'mewtwo', 'mew',
      'chikorita', 'cyndaquil', 'totodile', 'lugia', 'ho-oh', 'celebi',
      'treecko', 'torchic', 'mudkip', 'rayquaza', 'kyogre', 'groudon',
      'turtwig', 'chimchar', 'piplup', 'dialga', 'palkia', 'giratina',
      'victini', 'snivy', 'tepig', 'oshawott', 'reshiram', 'zekrom',
      'chespin', 'fennekin', 'froakie', 'xerneas', 'yveltal', 'zygarde',
      'rowlet', 'litten', 'popplio', 'solgaleo', 'lunala', 'necrozma',
      'grookey', 'scorbunny', 'sobble', 'zacian', 'zamazenta', 'eternatus',
      'sprigatito', 'fuecoco', 'quaxly', 'koraidon', 'miraidon',
      'zapdos', 'articuno', 'moltres', 'duraludon', 'sneasler', 'sneasel', 'giratina'
    ];
    
    // Find similar names using fuzzy matching
    const fuzzyMatches = commonPokemonNames.filter(name => {
      const distance = levenshteinDistance(query.toLowerCase(), name.toLowerCase());
      const maxLength = Math.max(query.length, name.length);
      const similarity = (maxLength - distance) / maxLength;
      return similarity >= 0.6; // 60% similarity threshold
    });
    
    variants.push(...fuzzyMatches);
    
    // Remove duplicates and return
    return Array.from(new Set(variants));
  };

  const levenshteinDistance = (str1: string, str2: string): number => {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
    
    for (let i = 0; i <= str1.length; i += 1) {
      matrix[0][i] = i;
    }
    
    for (let j = 0; j <= str2.length; j += 1) {
      matrix[j][0] = j;
    }
    
    for (let j = 1; j <= str2.length; j += 1) {
      for (let i = 1; i <= str1.length; i += 1) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1, // deletion
          matrix[j - 1][i] + 1, // insertion
          matrix[j - 1][i - 1] + indicator, // substitution
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  };

  const handlePokemonSelect = (pokemon: Pokemon) => {
    // In hard guessing mode, pass both pokemon and whether it's correct
    if (settings.hardGuessingMode) {
      const isCorrect = checkConstraints(pokemon);
      onSelect(pokemon, isCorrect);
    } else {
      onSelect(pokemon);
    }
    onClose();
    setSearchQuery('');
    setSearchResults([]); // Clear results when closing
  };

  const checkConstraints = (pokemon: Pokemon): boolean => {
    const constraintObjects = constraints.map(c => ConstraintEngine.stringToConstraint(c));
    const isValid = ConstraintEngine.validateMultipleConstraints(pokemon, constraintObjects);
    
    // Debug logging for specific problematic cases (only in development)
    if (!isValid && process.env.NODE_ENV === 'development' && window.localStorage.getItem('debug-pokemon-constraints')) {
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-slate-900">Select a Pokémon</h2>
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
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                // Trigger debounced search automatically as user types
                if (e.target.value.trim()) {
                  setLoading(true);
                  debouncedSearch(e.target.value);
                } else {
                  setSearchResults([]);
                  setLoading(false);
                }
              }}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search by name or ID..."
              className="flex-1 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white placeholder-slate-400"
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
            {searchResults.map((pokemon, index) => {
              const meetsConstraints = checkConstraints(pokemon);
              const isRevealed = revealedPokemon.has(pokemon.id);
              
              // Determine styling and click behavior based on hard guessing mode
              const getCardStyling = () => {
                if (settings.hardGuessingMode) {
                  // Hard mode: all Pokemon show neutral colors
                  return 'border-slate-300 bg-slate-50 hover:bg-slate-100 hover:shadow-md';
                } else {
                  // Normal mode: color-coded by correctness
                  return meetsConstraints 
                    ? 'border-green-300 bg-green-50 hover:bg-green-100 hover:shadow-md' 
                    : 'border-red-300 bg-red-50 opacity-60 cursor-not-allowed';
                }
              };
              
              const canSelect = settings.hardGuessingMode || meetsConstraints;
              
              return (
                                        <div
                          key={pokemon.id}
                          className={`
                            relative p-3 rounded-lg border text-center transition-all cursor-pointer
                            ${getCardStyling()}
                          `}
                          onClick={() => canSelect && handlePokemonSelect(pokemon)}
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
                          {/* Advanced image optimization available:
                            <div className="w-16 h-16 mx-auto mb-2 relative">
                              <OptimizedPokemonImage
                                src={pokemon.sprite_url}
                                alt={pokemon.name}
                                className="w-full h-full"
                                priority={index < 4}
                                fallbackText={pokemon.name?.charAt(0)}
                              />
                            </div>
                          */}
                          <div className="text-sm font-medium capitalize pointer-events-none text-slate-900">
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
                  
                  {!meetsConstraints && !settings.hardGuessingMode && (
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