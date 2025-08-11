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
  evolution_stage?: string;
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
          evolution_stage,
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

  // Enhanced fallback for custom evolution chains that don't exist in PokeAPI
  const buildEnhancedFallbackTree = async (pokemon: EvolutionPokemon[]): Promise<{
    stages: EvolutionPokemon[][];
    relationships: Map<string, string[]>;
  }> => {
    console.log(`🔧 Building enhanced fallback tree for ${pokemon.length} Pokemon:`, pokemon.map(p => p.name));
    
    // Use evolution_stage data from our database to build proper tree
    const stageMap: { [key: string]: EvolutionPokemon[] } = {};
    const relationships = new Map<string, string[]>();
    
    // Group Pokemon by their evolution stage
    pokemon.forEach(p => {
      const stage = p.evolution_stage || 'basic';
      if (!stageMap[stage]) stageMap[stage] = [];
      stageMap[stage].push(p);
    });
    
    // Convert to ordered stages array
    const stageOrder = ['basic', 'first', 'second', 'third'];
    const stages: EvolutionPokemon[][] = [];
    
    stageOrder.forEach(stageName => {
      if (stageMap[stageName] && stageMap[stageName].length > 0) {
        stages.push(stageMap[stageName].sort((a, b) => a.id - b.id));
      }
    });
    
    // Build relationships based on stage progression
    for (let i = 0; i < stages.length - 1; i++) {
      const currentStage = stages[i];
      const nextStage = stages[i + 1];
      
      if (currentStage.length === 1 && nextStage.length === 1) {
        // Simple 1:1 evolution
        relationships.set(currentStage[0].name, [nextStage[0].name]);
      } else if (currentStage.length === 1 && nextStage.length > 1) {
        // 1:many branching evolution
        relationships.set(currentStage[0].name, nextStage.map(p => p.name));
      } else {
        // Complex relationships - use simple linking
        currentStage.forEach((parent, index) => {
          if (nextStage[index]) {
            relationships.set(parent.name, [nextStage[index].name]);
          }
        });
      }
    }
    
    console.log(`✅ Enhanced fallback created ${stages.length} stages:`, stages.map(stage => stage.map(p => p.name)));
    console.log(`🔗 Fallback relationships:`, Object.fromEntries(relationships));
    
    return { stages, relationships };
  };

  // Custom evolution overrides for problematic regional forms
  const customEvolutions: { [key: string]: {
    stages: string[][];
    relationships: { [key: string]: string[] };
    note?: string;
  } } = {
    'marowak-alola': {
      stages: [['cubone'], ['marowak-alola']],
      relationships: { 'cubone': ['marowak-alola'] },
      note: 'Cubone evolves to Alolan Marowak at Level 28 during night time in Alola region'
    },
    'mr-mime-galar': {
      stages: [['mime-jr'], ['mr-mime-galar'], ['mr-rime']],
      relationships: { 'mime-jr': ['mr-mime-galar'], 'mr-mime-galar': ['mr-rime'] },
      note: 'Galarian Mr. Mime evolution line: Mime Jr. → Mr. Mime-Galar → Mr. Rime'
    },
    'mr-rime': {
      stages: [['mime-jr'], ['mr-mime-galar'], ['mr-rime']],
      relationships: { 'mime-jr': ['mr-mime-galar'], 'mr-mime-galar': ['mr-rime'] },
      note: 'Galarian Mr. Mime evolution line: Mime Jr. → Mr. Mime-Galar → Mr. Rime'
    },
    // darumaka-galar removed - darmanitan-galar doesn't exist in PokeAPI (Galarian Darumaka doesn't evolve)
    // Add more custom overrides here as needed
  };

  // Build custom evolution tree from override data
  const buildCustomEvolutionTree = (customData: typeof customEvolutions[string], allPokemon: EvolutionPokemon[]): {
    stages: EvolutionPokemon[][];
    relationships: Map<string, string[]>;
  } => {
    const stages: EvolutionPokemon[][] = [];
    const relationships = new Map<string, string[]>();
    
    // Build stages from custom data
    customData.stages.forEach(stageNames => {
      const stagePokemon = stageNames.map(name => 
        allPokemon.find(p => p.name === name)
      ).filter(Boolean) as EvolutionPokemon[];
      
      if (stagePokemon.length > 0) {
        stages.push(stagePokemon.sort((a, b) => a.id - b.id));
      }
    });
    
    // Build relationships from custom data
    Object.entries(customData.relationships).forEach(([parent, children]) => {
      relationships.set(parent, children);
    });
    
    console.log(`✅ Using custom evolution data: ${customData.note || 'Custom evolution tree'}`);
    console.log(`🔗 Stages:`, stages.map(stage => stage.map(p => p.name)));
    console.log(`🔗 Relationships:`, Object.fromEntries(relationships));
    
    return { stages, relationships };
  };

  // Build evolution tree using PokeAPI data primarily, with minimal fallbacks
  const buildEvolutionTree = async (pokemon: EvolutionPokemon[], chainId?: number, currentPokemonName?: string): Promise<{
    stages: EvolutionPokemon[][];
    relationships: Map<string, string[]>;
  }> => {
    if (pokemon.length === 0) return { stages: [], relationships: new Map() };
    if (pokemon.length === 1) return { stages: [pokemon], relationships: new Map() };

    // PRIORITY 1: Check for custom evolution override
    if (currentPokemonName && customEvolutions[currentPokemonName]) {
      console.log(`🎯 Found custom evolution override for ${currentPokemonName}`);
      return buildCustomEvolutionTree(customEvolutions[currentPokemonName], pokemon);
    }

    // SPECIAL CASE: Regional forms that share evolution chains but should be separate
    const pokemonNames = pokemon.map(p => p.name);
    
    // Helper function to determine which regional line a Pokemon belongs to
    const getRegionalLine = (pokemonName: string): string | null => {
      // Detect regional suffix first
      if (pokemonName.endsWith('-alola')) return 'alolan';
      if (pokemonName.endsWith('-galar')) return 'galarian';
      if (pokemonName.endsWith('-hisui')) return 'hisuian';
      if (pokemonName.endsWith('-paldea')) return 'paldean';
      
      // Handle evolved regional forms that don't have regional suffixes
      const regionalEvolutionResults: { [key: string]: string } = {
        // Galarian evolutions that don't have -galar suffix
        'runerigus': 'galarian',     // From yamask-galar
        'cursola': 'galarian',       // From corsola-galar
        'sirfetchd': 'galarian',     // From farfetchd-galar
        'perrserker': 'galarian',    // From meowth-galar
        'obstagoon': 'galarian',     // From linoone-galar
        
        // Hisuian evolutions that don't have -hisui suffix  
        'overqwil': 'hisuian',       // From qwilfish-hisui
        'sneasler': 'hisuian',       // From sneasel-hisui
        
        // Paldean evolutions that don't have -paldea suffix
        'clodsire': 'paldean',       // From wooper-paldea
      };
      
      // Check if this Pokemon is a regional evolution result
      if (regionalEvolutionResults[pokemonName]) {
        return regionalEvolutionResults[pokemonName];
      }
      
      // Special cases where base Pokemon can evolve into regional forms
      const specialRegionalEvolutions = [
        // Pokemon that can evolve into regional forms depending on region
        'pikachu',    // Can evolve to Raichu or Raichu-Alola
        'cubone',     // Can evolve to Marowak or Marowak-Alola
        'exeggcute',  // Can evolve to Exeggutor or Exeggutor-Alola
        'koffing',    // Can evolve to Weezing or Weezing-Galar
        'mime-jr',    // Can evolve to Mr. Mime or Mr. Mime-Galar
        'petilil',    // Can evolve to Lilligant or Lilligant-Hisui
      ];
      
      // Check if this Pokemon is in a chain with regional forms
      const hasRegionalForms = pokemon.some(p => 
        p.name.endsWith('-alola') || p.name.endsWith('-galar') || 
        p.name.endsWith('-hisui') || p.name.endsWith('-paldea') ||
        regionalEvolutionResults[p.name]
      );
      
      if (hasRegionalForms) {
        // If viewing a base form that can have regional evolutions,
        // determine the region from the current Pokemon being viewed
        if (specialRegionalEvolutions.includes(pokemonName)) {
          // Check what regional forms exist in this chain
          const currentRegion = currentPokemonName?.endsWith('-alola') ? 'alolan' :
                              currentPokemonName?.endsWith('-galar') ? 'galarian' :
                              currentPokemonName?.endsWith('-hisui') ? 'hisuian' :
                              currentPokemonName?.endsWith('-paldea') ? 'paldean' :
                              (currentPokemonName && regionalEvolutionResults[currentPokemonName]) || 'kantonian';
          return currentRegion;
        }
        
        // For other base forms in chains with regional variants, default to kantonian
        return 'kantonian';
      }
      
      return null; // No regional splitting needed
    };
    
    // Check if this is a mixed regional chain
    if (currentPokemonName) {
      const currentLine = getRegionalLine(currentPokemonName);
      
      if (currentLine) {
        console.log(`🌍 Handling regional evolution for ${currentPokemonName} (${currentLine} line)`);
        
        // Filter Pokemon to only show the same regional line
        const regionalPokemon = pokemon.filter(p => getRegionalLine(p.name) === currentLine);
        
        if (regionalPokemon.length > 0 && regionalPokemon.length < pokemon.length) {
          // Build evolution tree for just this regional line
          const stages: EvolutionPokemon[][] = [];
          const relationships = new Map<string, string[]>();
          
          // Define regional evolution structures
          const regionalEvolutions: { [key: string]: { [key: string]: string[] } } = {
            kantonian: {
              'meowth': ['persian'],
              'pichu': ['pikachu'],
              'pikachu': ['raichu'],
              'cubone': ['marowak'],
              'koffing': ['weezing'],
              'mime-jr': ['mr-mime'],
              'wooper': ['quagsire'],
              'exeggcute': ['exeggutor'],
              'rattata': ['raticate'],
              'sandshrew': ['sandslash'],
              'vulpix': ['ninetales'],
              'diglett': ['dugtrio'],
              'geodude': ['graveler'],
              'graveler': ['golem'],
              'grimer': ['muk'],
              'slowpoke': ['slowbro'],
              'farfetchd': [],  // Does not evolve in Kanto
              'ponyta': ['rapidash'],
              'corsola': [],    // Does not evolve in base form
              'zigzagoon': ['linoone'],
              'darumaka': ['darmanitan-standard'],
              'yamask': ['cofagrigus'],
              'stunfisk': [],   // Does not evolve in base form
              'growlithe': ['arcanine'],
              'voltorb': ['electrode'],
              'qwilfish': [],   // Does not evolve in base form
              'sneasel': ['weavile'],
              'petilil': ['lilligant'] // Petilil evolves to base Lilligant in non-Hisui regions
            },
            alolan: {
              'rattata-alola': ['raticate-alola'],
              'raticate-alola': [],
              'pikachu': ['raichu-alola'], // Pikachu can evolve to Alolan Raichu in Alola
              'raichu-alola': [],
              'sandshrew-alola': ['sandslash-alola'],
              'sandslash-alola': [],
              'vulpix-alola': ['ninetales-alola'],
              'ninetales-alola': [],
              'diglett-alola': ['dugtrio-alola'],
              'dugtrio-alola': [],
              'meowth-alola': ['persian-alola'],
              'persian-alola': [],
              'geodude-alola': ['graveler-alola'],
              'graveler-alola': ['golem-alola'],
              'golem-alola': [],
              'grimer-alola': ['muk-alola'],
              'muk-alola': [],
              'exeggcute': ['exeggutor-alola'], // Exeggcute can evolve to Alolan Exeggutor in Alola
              'exeggutor-alola': [],
              'cubone': ['marowak-alola'], // Cubone can evolve to Alolan Marowak in Alola
              'marowak-alola': []
            },
            galarian: {
              'meowth-galar': ['perrserker'],
              'perrserker': [],
              'ponyta-galar': ['rapidash-galar'],
              'rapidash-galar': [],
              'slowpoke-galar': ['slowbro-galar', 'slowking-galar'],
              'slowbro-galar': [],
              'slowking-galar': [],
              'farfetchd-galar': ['sirfetchd'],
              'sirfetchd': [],
              'koffing': ['weezing-galar'], // Koffing can evolve to Galarian Weezing in Galar
              'weezing-galar': [],
              'mime-jr': ['mr-mime-galar'],
              'mr-mime-galar': ['mr-rime'],
              'mr-rime': [],
              'articuno-galar': [],
              'zapdos-galar': [],
              'moltres-galar': [],
              'corsola-galar': ['cursola'],
              'cursola': [], // Evolved from Corsola-Galar
              'zigzagoon-galar': ['linoone-galar'],
              'linoone-galar': ['obstagoon'],
              'obstagoon': [],
              'darumaka-galar': [], // Does not evolve (Darmanitan-Galar missing from PokeAPI)
              'yamask-galar': ['runerigus'],
              'runerigus': [], // Evolved from Yamask-Galar
              'stunfisk-galar': [] // Does not evolve
            },
            hisuian: {
              'growlithe-hisui': ['arcanine-hisui'],
              'arcanine-hisui': [],
              'voltorb-hisui': ['electrode-hisui'],
              'electrode-hisui': [],
              'typhlosion-hisui': [],
              'qwilfish-hisui': ['overqwil'],
              'overqwil': [],
              'sneasel-hisui': ['sneasler'],
              'sneasler': [],
              'samurott-hisui': [],
              'petilil': ['lilligant-hisui'], // Petilil can evolve to Hisuian Lilligant in Hisui
              'lilligant-hisui': [], // Evolved from Petilil in Hisui
              'zorua-hisui': ['zoroark-hisui'],
              'zoroark-hisui': [],
              'braviary-hisui': [],
              'sliggoo-hisui': ['goodra-hisui'],
              'goodra-hisui': [],
              'avalugg-hisui': [],
              'decidueye-hisui': []
            },
            paldean: {
              'wooper-paldea': ['clodsire'],
              'clodsire': [],
              'tauros-paldea-combat': [],
              'tauros-paldea-blaze': [],
              'tauros-paldea-aqua': []
            }
          };
          
          const lineEvolutions = regionalEvolutions[currentLine] || {};
          
          // Build stages based on evolution structure
          const stageMap: { [key: string]: number } = {};
          
          // Assign stage numbers
          for (const pokemon of regionalPokemon) {
            if (!stageMap[pokemon.name]) {
              // Check if this Pokemon is an evolution of another
              let isEvolution = false;
              for (const [parent, children] of Object.entries(lineEvolutions)) {
                if (children.includes(pokemon.name)) {
                  stageMap[pokemon.name] = (stageMap[parent] || 0) + 1;
                  isEvolution = true;
                  break;
                }
              }
              
              // If not an evolution, it's a base form
              if (!isEvolution) {
                stageMap[pokemon.name] = 0;
              }
            }
          }
          
          // Group Pokemon by stage
          const maxStage = Math.max(...Object.values(stageMap));
          for (let i = 0; i <= maxStage; i++) {
            stages.push([]);
          }
          
          for (const pokemon of regionalPokemon) {
            const stage = stageMap[pokemon.name] || 0;
            stages[stage].push(pokemon);
          }
          
          // Set up relationships
          for (const [parent, children] of Object.entries(lineEvolutions)) {
            const parentPokemon = regionalPokemon.find(p => p.name === parent);
            const childPokemon = children.map(child => regionalPokemon.find(p => p.name === child)).filter(Boolean);
            
            if (parentPokemon && childPokemon.length > 0) {
              relationships.set(parent, children);
            }
          }
          
          return { 
            stages: stages.filter(stage => stage.length > 0).map(stage => stage.sort((a, b) => a.id - b.id)), 
            relationships 
          };
        }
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
        } else if (response.status === 404) {
          console.log(`⚠️ Custom evolution chain ${chainId} not found in PokeAPI, using enhanced fallback logic`);
          // For custom chains (550+), use enhanced database-only logic
          return await buildEnhancedFallbackTree(pokemon);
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
