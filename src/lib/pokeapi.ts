import { Pokemon } from '@/types';
import { supabase } from './supabase';

const POKEAPI_BASE_URL = 'https://pokeapi.co/api/v2';

interface PokeAPIResponse {
  id: number;
  name: string;
  types: Array<{ type: { name: string } }>;
  height: number;
  weight: number;
  stats: Array<{ stat: { name: string }; base_stat: number }>;
  abilities: Array<{ ability: { name: string }; is_hidden: boolean }>;
  sprites: {
    front_default: string;
    other: {
      'official-artwork': {
        front_default: string;
      };
    };
  };
  species: {
    url: string;
  };
}

interface SpeciesResponse {
  generation: { name: string };
  color: { name: string };
  is_legendary: boolean;
  is_mythical: boolean;
  is_baby: boolean;
  evolution_chain: { url: string };
  evolves_from_species: { name: string; url: string } | null;
}

// Cache duration in seconds (24 hours)
const CACHE_DURATION = 24 * 60 * 60;

class PokeAPIService {
  private cache = new Map<string, { data: any; timestamp: number }>();
  private maxCacheSize = 1000; // Prevent memory leaks
  private activeRequests = new Map<string, Promise<any>>(); // Prevent duplicate requests

  private async fetchWithCache<T>(url: string): Promise<T> {
    const now = Date.now();
    const cached = this.cache.get(url);
    
    // Return cached data if valid
    if (cached && (now - cached.timestamp) < CACHE_DURATION * 1000) {
      return cached.data;
    }

    // Check for active request to prevent duplicates
    const activeRequest = this.activeRequests.get(url);
    if (activeRequest) {
      return activeRequest;
    }

    // Create new request
    const requestPromise = this.makeRequest<T>(url);
    this.activeRequests.set(url, requestPromise);

    try {
      const data = await requestPromise;
      
      // Manage cache size to prevent memory leaks
      if (this.cache.size >= this.maxCacheSize) {
        // Remove oldest entries
        const entries = Array.from(this.cache.entries());
        entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
        const toRemove = entries.slice(0, Math.floor(this.maxCacheSize * 0.2));
        toRemove.forEach(([key]) => this.cache.delete(key));
      }
      
      this.cache.set(url, { data, timestamp: now });
      return data;
    } finally {
      this.activeRequests.delete(url);
    }
  }

  private async makeRequest<T>(url: string): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    try {
      const response = await fetch(url, { 
        signal: controller.signal,
        headers: {
          'User-Agent': 'Pokedoku-Clone/1.0.0',
        }
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Request timeout for ${url}`);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private getGenerationNumber(generationName: string): number {
    const genMap: Record<string, number> = {
      'generation-i': 1,
      'generation-ii': 2,
      'generation-iii': 3,
      'generation-iv': 4,
      'generation-v': 5,
      'generation-vi': 6,
      'generation-vii': 7,
      'generation-viii': 8,
      'generation-ix': 9,
    };
    return genMap[generationName] || 1;
  }

  private getRegionFromGeneration(generation: number): string {
    const regionMap: Record<number, string> = {
      1: 'Kanto',
      2: 'Johto', 
      3: 'Hoenn',
      4: 'Sinnoh',
      5: 'Unova',
      6: 'Kalos',
      7: 'Alola',
      8: 'Galar',
      9: 'Paldea',
    };
    return regionMap[generation] || 'Unknown';
  }

  async fetchPokemon(pokemonIdOrName: number | string): Promise<Pokemon> {
    try {
      // Check cache in Supabase first (skip if not configured)
      if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
        try {
          const cacheQuery = typeof pokemonIdOrName === 'number' 
            ? supabase.from('pokemon_cache').select('*').eq('id', pokemonIdOrName)
            : supabase.from('pokemon_cache').select('*').eq('name', pokemonIdOrName.toLowerCase());
          
          const { data: cachedPokemon, error } = await cacheQuery.single();

          if (!error && cachedPokemon && this.isCacheValid(cachedPokemon.cached_at)) {
            return cachedPokemon;
          }
        } catch (cacheError) {
          console.warn('Cache lookup failed:', cacheError);
          // Continue to fetch from PokeAPI
        }
      }

      // Fetch from PokeAPI
      const pokemonData = await this.fetchWithCache<PokeAPIResponse>(
        `${POKEAPI_BASE_URL}/pokemon/${pokemonIdOrName}`
      );

      const speciesData = await this.fetchWithCache<SpeciesResponse>(
        pokemonData.species.url
      );

      const generation = this.getGenerationNumber(speciesData.generation.name);

      // Calculate derived stats
      const baseStatTotal = pokemonData.stats.reduce((total, stat) => total + stat.base_stat, 0);
      const canEvolve = speciesData.evolves_from_species !== null; // Has a pre-evolution, so can evolve
      const isBaby = speciesData.is_baby || false;

      const pokemon: Pokemon = {
        id: pokemonData.id,
        name: pokemonData.name,
        types: pokemonData.types.map(t => t.type.name),
        generation,
        region: this.getRegionFromGeneration(generation),
        height: pokemonData.height,
        weight: pokemonData.weight,
        stats: {
          hp: pokemonData.stats.find(s => s.stat.name === 'hp')?.base_stat || 0,
          attack: pokemonData.stats.find(s => s.stat.name === 'attack')?.base_stat || 0,
          defense: pokemonData.stats.find(s => s.stat.name === 'defense')?.base_stat || 0,
          special_attack: pokemonData.stats.find(s => s.stat.name === 'special-attack')?.base_stat || 0,
          special_defense: pokemonData.stats.find(s => s.stat.name === 'special-defense')?.base_stat || 0,
          speed: pokemonData.stats.find(s => s.stat.name === 'speed')?.base_stat || 0,
        },
        evolution_chain_id: parseInt(speciesData.evolution_chain.url.split('/').slice(-2, -1)[0]),
        evolution_stage: 1, // TODO: Calculate from evolution chain
        abilities: pokemonData.abilities.filter(a => !a.is_hidden).map(a => a.ability.name),
        hidden_ability: pokemonData.abilities.find(a => a.is_hidden)?.ability.name || '',
        sprite_url: pokemonData.sprites.other['official-artwork'].front_default || pokemonData.sprites.front_default,
        color: speciesData.color.name,
        is_legendary: speciesData.is_legendary,
        is_mythical: speciesData.is_mythical,
        // Enhanced fields for varied constraints
        is_baby: isBaby,
        can_evolve: canEvolve,
        base_stat_total: baseStatTotal,
      };

      // Cache in Supabase
      await this.cachePokemon(pokemon);

      return pokemon;
    } catch (error) {
      console.error('Error fetching Pokemon:', error);
      throw error;
    }
  }

  private isCacheValid(cachedAt: string): boolean {
    const now = new Date();
    const cached = new Date(cachedAt);
    const diffInSeconds = (now.getTime() - cached.getTime()) / 1000;
    return diffInSeconds < CACHE_DURATION;
  }

  private async cachePokemon(pokemon: Pokemon): Promise<void> {
    try {
      // Skip caching if Supabase not configured
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        return;
      }

      const { error } = await supabase
        .from('pokemon_cache')
        .upsert({
          ...pokemon,
          cached_at: new Date().toISOString(),
        });

      if (error) {
        console.warn('Failed to cache Pokemon:', error.message);
      }
    } catch (error) {
      console.error('Error caching Pokemon:', error);
      // Don't throw - caching failure shouldn't break the app
    }
  }

  async searchPokemon(query: string, limit: number = 20): Promise<Pokemon[]> {
    try {
      // Skip Supabase search if not configured
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        return [];
      }

      // First try to search in cache
      const { data: cachedResults, error } = await supabase
        .from('pokemon_cache')
        .select('*')
        .ilike('name', `%${query}%`)
        .limit(limit);

      if (error) {
        console.warn('Supabase search failed:', error.message);
        return [];
      }

      if (cachedResults && cachedResults.length > 0) {
        return cachedResults;
      }

      // If no cached results, return empty array
      return [];
    } catch (error) {
      console.error('Error searching Pokemon:', error);
      return [];
    }
  }

  async getRandomPokemon(count: number = 1): Promise<Pokemon[]> {
    // For large samples (puzzle generation), get comprehensive coverage
    if (count > 50) {
      return this.getComprehensivePokemonSample(count);
    }
    
    // For small samples, use original random method
    const results: Pokemon[] = [];
    const maxPokemonId = 1010; // Current max in PokeAPI

    for (let i = 0; i < count; i++) {
      const randomId = Math.floor(Math.random() * maxPokemonId) + 1;
      try {
        const pokemon = await this.fetchPokemon(randomId);
        results.push(pokemon);
      } catch (error) {
        console.error(`Error fetching random Pokemon ${randomId}:`, error);
      }
    }

    return results;
  }

  private async getComprehensivePokemonSample(count: number): Promise<Pokemon[]> {
    const results: Pokemon[] = [];
    
    // Use ALL generations for maximum coverage
    const generationRanges = [
      { gen: 1, start: 1, end: 151 },      // Gen 1: Kanto
      { gen: 2, start: 152, end: 251 },    // Gen 2: Johto  
      { gen: 3, start: 252, end: 386 },    // Gen 3: Hoenn
      { gen: 4, start: 387, end: 493 },    // Gen 4: Sinnoh
      { gen: 5, start: 494, end: 649 },    // Gen 5: Unova
      { gen: 6, start: 650, end: 721 },    // Gen 6: Kalos
      { gen: 7, start: 722, end: 809 },    // Gen 7: Alola
      { gen: 8, start: 810, end: 905 },    // Gen 8: Galar
      { gen: 9, start: 906, end: 1010 },   // Gen 9: Paldea
    ];
    
    // Sample roughly equally from ALL generations
    const perGeneration = Math.floor(count / generationRanges.length);
    const extraPokemon = count % generationRanges.length;
    
    console.log(`Fetching ${count} Pokemon from ALL ${generationRanges.length} generations (balanced sample)...`);
    
    for (let i = 0; i < generationRanges.length; i++) {
      const range = generationRanges[i];
      const sampleSize = perGeneration + (i < extraPokemon ? 1 : 0);
      
      console.log(`Gen ${range.gen}: Fetching ${sampleSize} Pokemon (IDs ${range.start}-${range.end})`);
      
      for (let j = 0; j < sampleSize; j++) {
        const randomId = Math.floor(Math.random() * (range.end - range.start + 1)) + range.start;
        try {
          const pokemon = await this.fetchPokemon(randomId);
          results.push(pokemon);
        } catch (error) {
          console.error(`Failed to fetch Pokemon ${randomId} from Gen ${range.gen}:`, error);
          // Continue with next attempt
        }
      }
    }
    
    console.log(`✅ Comprehensive sampling complete: ${results.length} Pokemon from ${generationRanges.length} generations`);
    return results;
  }
}

export const pokeApiService = new PokeAPIService();