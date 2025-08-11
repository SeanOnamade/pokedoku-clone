import React, { useState, useEffect } from 'react';
import { Pokemon } from '@/types';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/badge';
import { Loader2, ChevronRight, Zap, Crown, Star } from 'lucide-react';

interface EvolutionTreeProps {
  pokemon: Pokemon;
}

interface EvolutionPokemon {
  id: number;
  name: string;
  sprite_url: string;
  evolution_trigger: string;
  evolution_item?: string;
  evolution_min_level?: number;
  evolution_conditions: any;
  is_legendary: boolean;
  is_mythical: boolean;
  types: string[];
}

interface EvolutionChain {
  chain_id: number;
  pokemon: EvolutionPokemon[];
}

// PokeAPI evolution chain structure
interface PokeAPIEvolutionChain {
  evolution_details: any[];
  evolves_to: PokeAPIEvolutionChain[];
  is_baby: boolean;
  species: {
    name: string;
    url: string;
  };
}

interface EvolutionNode {
  pokemon: EvolutionPokemon;
  evolutions: EvolutionNode[];
  evolutionMethod?: string;
}

// Use centralized Supabase client that safely handles missing env vars in CI

export default function EvolutionTree({ pokemon }: EvolutionTreeProps) {
  const [evolutionChain, setEvolutionChain] = useState<EvolutionChain | null>(null);
  const [evolutionTree, setEvolutionTree] = useState<EvolutionPokemon[][]>([]);
  const [evolutionRelationships, setEvolutionRelationships] = useState<Map<string, string[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPokemon, setSelectedPokemon] = useState<string>(pokemon.name);
  const [currentPokemonName] = useState<string>(pokemon.name); // Track the Pokemon we're viewing

  useEffect(() => {
    fetchEvolutionChain();
  }, [pokemon]);

  const fetchEvolutionChain = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get the evolution chain for this Pokemon
      const { data: pokemonData, error: pokemonError } = await supabase
        .from('pokemon')
        .select('evolution_chain_id')
        .eq('name', pokemon.name)
        .single();

      if (pokemonError) {
        throw new Error(`Failed to get evolution chain ID: ${pokemonError.message}`);
      }

      if (!pokemonData?.evolution_chain_id) {
        // Pokemon doesn't evolve - show single node tree
        const singlePokemonData = [{
          id: pokemon.id,
          name: pokemon.name,
          sprite_url: pokemon.sprite_url || '',
          evolution_trigger: 'base',
          evolution_item: undefined,
          evolution_min_level: undefined,
          evolution_conditions: null,
          is_legendary: pokemon.is_legendary || false,
          is_mythical: pokemon.is_mythical || false,
          types: pokemon.types || []
        }];
        
        setEvolutionChain({ 
          chain_id: 0, 
          pokemon: singlePokemonData
        });
        
        // Build single Pokemon tree
        const treeData = await buildEvolutionTree(singlePokemonData, 0, currentPokemonName);
        setEvolutionTree(treeData.stages);
        setEvolutionRelationships(treeData.relationships);
        setLoading(false);
        return;
      }

      // Fetch actual evolution chain from PokeAPI to get proper structure
      const evolutionChainResponse = await fetch(`https://pokeapi.co/api/v2/evolution-chain/${pokemonData.evolution_chain_id}/`);
      if (!evolutionChainResponse.ok) {
        throw new Error(`Failed to fetch evolution chain from PokeAPI: ${evolutionChainResponse.status}`);
      }
      const evolutionChainData = await evolutionChainResponse.json();

      // Get all Pokemon in the same evolution chain from our database
      const { data: chainPokemon, error: chainError } = await supabase
        .from('pokemon')
        .select(`
          pokedex_number,
          name,
          sprite_url,
          evolution_trigger,
          evolution_item,
          evolution_min_level,
          evolution_conditions,
          is_legendary,
          is_mythical,
          types
        `)
        .eq('evolution_chain_id', pokemonData.evolution_chain_id)
        .order('pokedex_number');

      if (chainError) {
        throw new Error(`Failed to get evolution chain: ${chainError.message}`);
      }

      if (chainPokemon) {
        // Convert to our format
        const evolutionPokemon = chainPokemon.map((p: any) => ({
          id: p.pokedex_number,
          name: p.name,
          sprite_url: p.sprite_url || '',
          evolution_trigger: p.evolution_trigger || 'base',
          evolution_item: p.evolution_item,
          evolution_min_level: p.evolution_min_level,
          evolution_conditions: p.evolution_conditions,
          is_legendary: p.is_legendary || false,
          is_mythical: p.is_mythical || false,
          types: p.types || []
        }));

        const chainData = {
          chain_id: pokemonData.evolution_chain_id,
          pokemon: evolutionPokemon
        };
        
        setEvolutionChain(chainData);
        
        // Build the evolution tree using PokeAPI data
        const treeData = await buildEvolutionTree(evolutionPokemon, pokemonData.evolution_chain_id, currentPokemonName);
        setEvolutionTree(treeData.stages);
        setEvolutionRelationships(treeData.relationships);
      }
    } catch (err) {
      console.error('Error fetching evolution chain:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const formatEvolutionCondition = (evo: EvolutionPokemon): string => {
    if (evo.evolution_trigger === 'base') return 'Base form';
    
    const conditions = [];
    
    if (evo.evolution_min_level) {
      conditions.push(`Level ${evo.evolution_min_level}`);
    }
    
    if (evo.evolution_item) {
      conditions.push(evo.evolution_item.replace('-', ' '));
    }
    
    if (evo.evolution_trigger && evo.evolution_trigger !== 'level-up' && evo.evolution_trigger !== 'use-item') {
      conditions.push(evo.evolution_trigger.replace('-', ' '));
    }

    // Check for special conditions in evolution_conditions JSON
    if (evo.evolution_conditions) {
      const cond = evo.evolution_conditions;
      if (cond.time_of_day) conditions.push(`at ${cond.time_of_day}`);
      if (cond.location) conditions.push(`at ${cond.location}`);
      if (cond.minimum_happiness) conditions.push(`happiness ${cond.minimum_happiness}+`);
      if (cond.known_move) conditions.push(`knowing ${cond.known_move}`);
      if (cond.gender) conditions.push(`${cond.gender} only`);
    }
    
    return conditions.length > 0 ? conditions.join(', ') : 'Special conditions';
  };

  const getEvolutionIcon = (trigger: string) => {
    switch (trigger) {
      case 'level-up': return '📈';
      case 'use-item': return '💎';
      case 'trade': return '🔄';
      case 'shed': return '🐛';
      case 'spin': return '🌪️';
      case 'three-critical-hits': return '⚔️';
      case 'take-damage': return '💥';
      case 'other': return '✨';
      default: return '🔹';
    }
  };

  // Parse PokeAPI evolution chain into proper tree structure with relationships
  const parsePokeAPIEvolutionChain = (chain: PokeAPIEvolutionChain, allPokemon: EvolutionPokemon[]): {
    stages: EvolutionPokemon[][];
    relationships: Map<string, string[]>; // parent -> [children]
  } => {
    const stages: EvolutionPokemon[][] = [];
    const relationships = new Map<string, string[]>();
    
    // Helper function to find Pokemon by base name (handles forms)
    const findPokemonByBaseName = (baseName: string): EvolutionPokemon[] => {
      // First try exact match
      const exactMatch = allPokemon.filter(p => p.name === baseName);
      if (exactMatch.length > 0) return exactMatch;
      
      // Then try to find forms of this Pokemon
      const forms = allPokemon.filter(p => p.name.startsWith(baseName + '-'));
      return forms;
    };
    
    // Helper function to traverse the evolution tree and assign stages correctly
    const traverse = (node: PokeAPIEvolutionChain, currentStage: number = 0) => {
      const pokemonName = node.species.name;
      const matchingPokemon = findPokemonByBaseName(pokemonName);
      
      if (matchingPokemon.length > 0) {
        // Ensure we have enough stages
        while (stages.length <= currentStage) {
          stages.push([]);
        }
        
        // Add all matching Pokemon to the current stage (avoid duplicates)
        for (const pokemon of matchingPokemon) {
          if (!stages[currentStage].find(p => p.name === pokemon.name)) {
            stages[currentStage].push(pokemon);
          }
        }
      }
      
      // Process all evolutions and track relationships
      if (node.evolves_to.length > 0) {
        const children = node.evolves_to.map(evo => evo.species.name);
        relationships.set(pokemonName, children);
        
        // Map relationships to all forms
        for (const parentPokemon of matchingPokemon) {
          const childNames: string[] = [];
          for (const childBaseName of children) {
            const childForms = findPokemonByBaseName(childBaseName);
            childNames.push(...childForms.map(f => f.name));
          }
          if (childNames.length > 0) {
            relationships.set(parentPokemon.name, childNames);
          }
        }
        
        for (const evolution of node.evolves_to) {
          traverse(evolution, currentStage + 1);
        }
      }
    };
    
    // Start traversal from the root (base Pokemon)
    traverse(chain, 0);
    
    // Clean up: remove empty stages and sort each stage by Pokedex number
    const cleanStages = stages.filter(stage => stage.length > 0)
                              .map(stage => stage.sort((a, b) => a.id - b.id));
    
    return { stages: cleanStages, relationships };
  };

  // Build evolution tree using PokeAPI data primarily, with minimal fallbacks
  const buildEvolutionTree = async (pokemon: EvolutionPokemon[], chainId?: number, currentPokemonName?: string): Promise<{
    stages: EvolutionPokemon[][];
    relationships: Map<string, string[]>;
  }> => {
    if (pokemon.length === 0) return { stages: [], relationships: new Map() };
    if (pokemon.length === 1) return { stages: [pokemon], relationships: new Map() };

    // SPECIAL CASE: Regional forms that share evolution chains but should be separate
    const pokemonNames = pokemon.map(p => p.name);
    const isWooperFamily = pokemonNames.some(name => 
      name === 'wooper' || name === 'wooper-paldea' || name === 'quagsire' || name === 'clodsire'
    );

    if (isWooperFamily && chainId === 96 && currentPokemonName) {
      console.log(`🌍 Handling Wooper family regional split for ${currentPokemonName}`);
      
      // Determine which evolution line to show based on current Pokemon
      if (currentPokemonName === 'wooper' || currentPokemonName === 'quagsire') {
        // Show regular Wooper → Quagsire line only
        const wooper = pokemon.find(p => p.name === 'wooper');
        const quagsire = pokemon.find(p => p.name === 'quagsire');
        const stages = [];
        const relationships = new Map<string, string[]>();
        if (wooper) stages.push([wooper]);
        if (quagsire) stages.push([quagsire]);
        if (wooper && quagsire) relationships.set(wooper.name, [quagsire.name]);
        return { stages: stages.filter(stage => stage.length > 0), relationships };
      } else if (currentPokemonName === 'wooper-paldea' || currentPokemonName === 'clodsire') {
        // Show Paldean Wooper → Clodsire line only
        const paldeanWooper = pokemon.find(p => p.name === 'wooper-paldea');
        const clodsire = pokemon.find(p => p.name === 'clodsire');
        const stages = [];
        const relationships = new Map<string, string[]>();
        if (paldeanWooper) stages.push([paldeanWooper]);
        if (clodsire) stages.push([clodsire]);
        if (paldeanWooper && clodsire) relationships.set(paldeanWooper.name, [clodsire.name]);
        return { stages: stages.filter(stage => stage.length > 0), relationships };
      }
    }

    // PRIMARY: Use PokeAPI evolution chain data
    if (chainId) {
      try {
        const response = await fetch(`https://pokeapi.co/api/v2/evolution-chain/${chainId}/`);
        if (response.ok) {
          const data = await response.json();
          const { stages, relationships } = parsePokeAPIEvolutionChain(data.chain, pokemon);
          if (stages.length > 0) {
            console.log(`✅ Using PokeAPI data for chain ${chainId}:`, stages.map(stage => stage.map(p => p.name)));
            console.log(`🔗 Evolution relationships:`, Object.fromEntries(relationships));
            return { stages, relationships };
          }
        }
      } catch (error) {
        console.error('Failed to fetch PokeAPI evolution chain:', error);
      }
    }
    
    // FALLBACK: Basic staging by Pokedex number (minimal heuristics)
    console.log(`⚠️ Using fallback logic for Pokemon:`, pokemon.map(p => p.name));
    const sortedPokemon = [...pokemon].sort((a, b) => a.id - b.id);
    const fallbackRelationships = new Map<string, string[]>();
    
    // Simple case: 2 Pokemon = 2-stage evolution
    if (sortedPokemon.length === 2) {
      fallbackRelationships.set(sortedPokemon[0].name, [sortedPokemon[1].name]);
      return {
        stages: [
          [sortedPokemon[0]],
          [sortedPokemon[1]]
        ],
        relationships: fallbackRelationships
      };
    }
    
    // Simple case: 3 Pokemon = 3-stage evolution (unless IDs suggest branching)
    if (sortedPokemon.length === 3) {
      const [first, second, third] = sortedPokemon;
      
      // Check if middle Pokemon is much closer to first (suggesting branching)
      const gap1to2 = second.id - first.id;
      const gap2to3 = third.id - second.id;
      
      if (gap1to2 <= 2 && gap2to3 > 10) {
        // Likely branching: first evolves into second and third
        fallbackRelationships.set(first.name, [second.name, third.name]);
        return {
          stages: [
            [first],
            [second, third]
          ],
          relationships: fallbackRelationships
        };
      } else {
        // Likely linear: first → second → third
        fallbackRelationships.set(first.name, [second.name]);
        fallbackRelationships.set(second.name, [third.name]);
        return {
          stages: [
            [first],
            [second],
            [third]
          ],
          relationships: fallbackRelationships
        };
      }
    }
    
    // Complex case: Group by ID gaps (heuristic for branching)
    const stages: EvolutionPokemon[][] = [];
    let currentStage: EvolutionPokemon[] = [sortedPokemon[0]];
    
    for (let i = 1; i < sortedPokemon.length; i++) {
      const current = sortedPokemon[i];
      const previous = sortedPokemon[i - 1];
      
      // If there's a significant gap, start new stage
      if (current.id - previous.id > 5) {
        stages.push([...currentStage]);
        currentStage = [current];
      } else {
        // Close IDs likely belong to same stage (branching)
        currentStage.push(current);
      }
    }
    
    if (currentStage.length > 0) {
      stages.push(currentStage);
    }
    
    // Build basic relationships for fallback (linear assumption)
    for (let i = 0; i < stages.length - 1; i++) {
      const currentStagePokemons = stages[i];
      const nextStagePokemons = stages[i + 1];
      
      if (currentStagePokemons.length === 1) {
        // Single parent -> all next stage children
        fallbackRelationships.set(currentStagePokemons[0].name, nextStagePokemons.map(p => p.name));
      }
    }
    
    return { stages, relationships: fallbackRelationships };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
        <span className="text-gray-600 dark:text-gray-400">Loading evolution tree...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-500 mb-2">⚠️ Error loading evolution data</div>
        <div className="text-sm text-gray-600 dark:text-gray-400">{error}</div>
      </div>
    );
  }

  if (!evolutionChain) {
    return (
      <div className="text-center py-8">
        <div className="text-6xl mb-4">🚫</div>
        <div className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-2">
          No Evolution Data
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Evolution information unavailable.
        </div>
      </div>
    );
  }

  // Handle single Pokemon (doesn't evolve) - show as single node tree
  if (evolutionChain.pokemon.length === 1) {
    const singlePokemon = evolutionChain.pokemon[0];
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
            Evolution Family
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            This Pokémon does not evolve
          </p>
        </div>

        <div className="flex justify-center">
          <div className="flex flex-col items-center space-y-2">
            <PokemonCard 
              pokemon={singlePokemon} 
              isSelected={selectedPokemon === singlePokemon.name}
              onClick={() => setSelectedPokemon(singlePokemon.name)}
            />
            <div className="text-xs text-center text-gray-600 dark:text-gray-400">
              Base Form
            </div>
          </div>
        </div>

        {/* Evolution Details for Single Pokemon */}
        {selectedPokemon && (
          <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
            <div>
              <h4 className="font-medium text-gray-800 dark:text-gray-200 mb-2 capitalize">
                {singlePokemon.name}
              </h4>
              <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                <div>Evolution Status: <span className="font-medium">Does not evolve</span></div>
                <div className="flex items-center gap-2">
                  Types: 
                  {singlePokemon.types.map(type => (
                    <Badge key={type} variant={type.toLowerCase() as any} className="text-xs">
                      {type}
                    </Badge>
                  ))}
                </div>
                {(singlePokemon.is_legendary || singlePokemon.is_mythical) && (
                  <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400">
                    {singlePokemon.is_legendary && <><Crown className="w-4 h-4" /> Legendary</>}
                    {singlePokemon.is_mythical && <><Star className="w-4 h-4" /> Mythical</>}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
          Evolution Family
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {evolutionChain.pokemon.length} Pokémon in this evolution line
        </p>
      </div>

      {/* Evolution Tree Visual */}
      <div className="space-y-6">
        {evolutionTree.map((stage, stageIndex) => (
          <div key={stageIndex} className="space-y-4">
            {/* Stage Label */}
            {evolutionTree.length > 1 && (
              <div className="text-center">
                <div className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {stageIndex === 0 ? 'Base Form' : `Stage ${stageIndex + 1}`}
                </div>
              </div>
            )}

            {/* Pokemon in this stage */}
            <div className={`flex flex-wrap items-center justify-center gap-4 ${
              stage.length > 1 ? 'grid grid-cols-2 md:grid-cols-3' : ''
            }`}>
              {stage.map((evo) => (
                <div key={evo.name} className="flex flex-col items-center space-y-2">
                  <PokemonCard 
                    pokemon={evo} 
                    isSelected={selectedPokemon === evo.name}
                    onClick={() => setSelectedPokemon(evo.name)}
                  />
                  {evo.evolution_trigger !== 'base' && (
                    <div className="text-xs text-center text-gray-600 dark:text-gray-400 max-w-32">
                      <div className="flex items-center justify-center gap-1">
                        <span>{getEvolutionIcon(evo.evolution_trigger)}</span>
                        <span>{formatEvolutionCondition(evo)}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Individual evolution arrows */}
            {stageIndex < evolutionTree.length - 1 && (
              <div className="space-y-2">
                {stage.map((pokemon) => {
                  const children = evolutionRelationships.get(pokemon.name) || [];
                  const nextStage = evolutionTree[stageIndex + 1];
                  const evolutionChildren = nextStage.filter(child => children.includes(child.name));
                  
                  if (evolutionChildren.length === 0) return null;
                  
                  return (
                    <div key={pokemon.name} className="flex justify-center">
                      <div className="flex items-center space-x-2">
                        <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                          {pokemon.name}
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {evolutionChildren.map(child => child.name).join(', ')}
                        </div>
                      </div>
                    </div>
                  );
                })}
                
                {/* Show general arrow only if there are valid evolutions */}
                {stage.some(pokemon => {
                  const children = evolutionRelationships.get(pokemon.name) || [];
                  const nextStage = evolutionTree[stageIndex + 1];
                  return nextStage.some(child => children.includes(child.name));
                }) && (
                  <div className="flex justify-center">
                    <ChevronRight className="w-6 h-6 text-gray-400 rotate-90" />
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Evolution Details for Selected Pokemon */}
      {selectedPokemon && (
        <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
          {(() => {
            const selected = evolutionChain.pokemon.find(p => p.name === selectedPokemon);
            if (!selected) return null;

            return (
              <div>
                <h4 className="font-medium text-gray-800 dark:text-gray-200 mb-2 capitalize">
                  {selected.name}
                </h4>
                <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <div>Evolution Method: <span className="font-medium">{formatEvolutionCondition(selected)}</span></div>
                  <div className="flex items-center gap-2">
                    Types: 
                    {selected.types.map(type => (
                      <Badge key={type} variant={type.toLowerCase() as any} className="text-xs">
                        {type}
                      </Badge>
                    ))}
                  </div>
                  {(selected.is_legendary || selected.is_mythical) && (
                    <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400">
                      {selected.is_legendary && <><Crown className="w-4 h-4" /> Legendary</>}
                      {selected.is_mythical && <><Star className="w-4 h-4" /> Mythical</>}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

// Pokemon Card Component for Evolution Tree
interface PokemonCardProps {
  pokemon: EvolutionPokemon;
  isSelected: boolean;
  onClick: () => void;
}

function PokemonCard({ pokemon, isSelected, onClick }: PokemonCardProps) {
  return (
    <button
      onClick={onClick}
      className={`relative p-3 rounded-lg border-2 transition-all duration-200 hover:scale-105 ${
        isSelected 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-lg' 
          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
      }`}
    >
      <div className="flex flex-col items-center space-y-2">
        <div className="relative">
          <img 
            src={pokemon.sprite_url || '/placeholder-pokemon.png'} 
            alt={pokemon.name}
            className="w-16 h-16 object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/placeholder-pokemon.png';
            }}
          />
          {(pokemon.is_legendary || pokemon.is_mythical) && (
            <div className="absolute -top-1 -right-1">
              {pokemon.is_legendary && <Crown className="w-4 h-4 text-yellow-500" />}
              {pokemon.is_mythical && <Star className="w-4 h-4 text-purple-500" />}
            </div>
          )}
        </div>
        <div className="text-xs font-medium text-gray-800 dark:text-gray-200 capitalize text-center">
          {pokemon.name}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          #{pokemon.id.toString().padStart(4, '0')}
        </div>
      </div>
    </button>
  );
}
