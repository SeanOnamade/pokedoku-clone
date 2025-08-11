import React, { useState, useEffect } from 'react';
import { Pokemon } from '@/types';
import { createClient } from '@supabase/supabase-js';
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

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function EvolutionTree({ pokemon }: EvolutionTreeProps) {
  const [evolutionChain, setEvolutionChain] = useState<EvolutionChain | null>(null);
  const [evolutionTree, setEvolutionTree] = useState<EvolutionPokemon[][]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPokemon, setSelectedPokemon] = useState<string>(pokemon.name);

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
        setEvolutionTree([singlePokemonData]);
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
        const evolutionPokemon = chainPokemon.map(p => ({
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
        const tree = await buildEvolutionTree(evolutionPokemon, pokemonData.evolution_chain_id);
        setEvolutionTree(tree);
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

  // Parse PokeAPI evolution chain into proper tree structure
  const parsePokeAPIEvolutionChain = (chain: PokeAPIEvolutionChain, allPokemon: EvolutionPokemon[]): EvolutionPokemon[][] => {
    const stages: EvolutionPokemon[][] = [];
    
    // Helper function to traverse the evolution tree
    const traverse = (node: PokeAPIEvolutionChain, currentStage: number = 0) => {
      const pokemonName = node.species.name;
      const pokemon = allPokemon.find(p => p.name === pokemonName);
      
      if (pokemon) {
        // Ensure we have enough stages
        while (stages.length <= currentStage) {
          stages.push([]);
        }
        
        // Add this Pokemon to the current stage
        if (!stages[currentStage].find(p => p.name === pokemonName)) {
          stages[currentStage].push(pokemon);
        }
      }
      
      // Process all evolutions (next stage)
      for (const evolution of node.evolves_to) {
        traverse(evolution, currentStage + 1);
      }
    };
    
    // Start traversal from the root
    traverse(chain, 0);
    
    // Remove empty stages and sort each stage by Pokedex number
    return stages.filter(stage => stage.length > 0)
                 .map(stage => stage.sort((a, b) => a.id - b.id));
  };

  // Build evolution tree using PokeAPI data if available, fallback to heuristics
  const buildEvolutionTree = async (pokemon: EvolutionPokemon[], chainId?: number) => {
    if (pokemon.length === 0) return [];
    if (pokemon.length === 1) return [pokemon];

    // If we have a chain ID, try to fetch the actual PokeAPI evolution chain
    if (chainId) {
      try {
        const response = await fetch(`https://pokeapi.co/api/v2/evolution-chain/${chainId}/`);
        if (response.ok) {
          const data = await response.json();
          const stages = parsePokeAPIEvolutionChain(data.chain, pokemon);
          if (stages.length > 0) {
            return stages;
          }
        }
      } catch (error) {
        console.error('Failed to fetch PokeAPI evolution chain:', error);
      }
    }
    
    // Fallback to heuristic-based logic for known families
    const pokemonNames = pokemon.map(p => p.name);
    
    // Eevee family - special case
    if (pokemonNames.includes('eevee')) {
      const eevee = pokemon.find(p => p.name === 'eevee');
      const eeveelutions = pokemon.filter(p => p.name !== 'eevee').sort((a, b) => a.id - b.id);
      
      const stages = [];
      if (eevee) stages.push([eevee]);
      if (eeveelutions.length > 0) stages.push(eeveelutions);
      return stages;
    }
    
    // Wooper family - handle regional split (separate evolution paths)
    if (pokemonNames.includes('wooper') || pokemonNames.includes('wooper-paldea')) {
      const stages = [];
      
      // Stage 1: Both Wooper forms (but they evolve separately)
      const stage1 = [];
      const regularWooper = pokemon.find(p => p.name === 'wooper');
      const paldeanWooper = pokemon.find(p => p.name === 'wooper-paldea');
      if (regularWooper) stage1.push(regularWooper);
      if (paldeanWooper) stage1.push(paldeanWooper);
      if (stage1.length > 0) stages.push(stage1);
      
      // Stage 2: Their respective evolutions (separate paths)
      const stage2 = [];
      const quagsire = pokemon.find(p => p.name === 'quagsire');
      const clodsire = pokemon.find(p => p.name === 'clodsire');
      if (quagsire) stage2.push(quagsire);
      if (clodsire) stage2.push(clodsire);
      if (stage2.length > 0) stages.push(stage2);
      
      return stages;
    }
    
    // Applin family - complex branching with Dipplin → Hydrapple
    if (pokemonNames.includes('applin')) {
      const stages = [];
      
      const applin = pokemon.find(p => p.name === 'applin');
      if (applin) stages.push([applin]);
      
      // Stage 2: Terminal evolutions + Dipplin (which continues)
      const stage2 = [];
      const flapple = pokemon.find(p => p.name === 'flapple');
      const appletun = pokemon.find(p => p.name === 'appletun');
      const dipplin = pokemon.find(p => p.name === 'dipplin');
      if (flapple) stage2.push(flapple);
      if (appletun) stage2.push(appletun);
      if (dipplin) stage2.push(dipplin);
      if (stage2.length > 0) stages.push(stage2);
      
      // Stage 3: Hydrapple (evolves from Dipplin only)
      const hydrapple = pokemon.find(p => p.name === 'hydrapple');
      if (hydrapple) stages.push([hydrapple]);
      
      return stages;
    }
    
    // Default: Sort by Pokedex number and use simple staging
    const sortedPokemon = [...pokemon].sort((a, b) => a.id - b.id);
    
    // For 2 Pokemon, simple two-stage evolution
    if (sortedPokemon.length === 2) {
      return [
        [sortedPokemon[0]],
        [sortedPokemon[1]]
      ];
    }
    
    // For 3 Pokemon, likely 3-stage evolution
    if (sortedPokemon.length === 3) {
      return [
        [sortedPokemon[0]],
        [sortedPokemon[1]],
        [sortedPokemon[2]]
      ];
    }
    
    // For more complex cases, group by ID proximity
    const stages: EvolutionPokemon[][] = [];
    let currentStage: EvolutionPokemon[] = [sortedPokemon[0]];
    
    for (let i = 1; i < sortedPokemon.length; i++) {
      const current = sortedPokemon[i];
      const previous = sortedPokemon[i - 1];
      
      // If there's a big gap in ID numbers, start new stage
      if (current.id - previous.id > 5) {
        stages.push([...currentStage]);
        currentStage = [current];
      } else {
        currentStage.push(current);
      }
    }
    
    if (currentStage.length > 0) {
      stages.push(currentStage);
    }
    
    return stages;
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

            {/* Arrow to next stage */}
            {stageIndex < evolutionTree.length - 1 && (
              <div className="flex justify-center">
                <ChevronRight className="w-6 h-6 text-gray-400 rotate-90" />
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
