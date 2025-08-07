import Fuse from 'fuse.js';
import { Pokemon } from '@/types';

// Fuse.js configuration for Pokemon search
const fuseOptions = {
  keys: [
    {
      name: 'name',
      weight: 0.9, // Primary search field (higher weight)
    },
    {
      name: 'display_name',
      weight: 0.5, // Secondary search field (for forms like "Pikachu (Cosplay)")
    }
  ],
  threshold: 0.25, // More strict matching (was 0.4) - reduces false positives like "moth" matching "meowth"
  distance: 80, // Reduced distance for more precise matching  
  minMatchCharLength: 2, // Require at least 2 characters to match
  includeScore: true, // Include match scores for sorting
  ignoreLocation: false, // Prefer matches at the beginning of words
  findAllMatches: true, // Find all good matches per field
  shouldSort: true, // Sort results by relevance
};

/**
 * Fuzzy search service using Fuse.js for Pokemon
 */
export class FuzzySearchService {
  private fuse: Fuse<Pokemon> | null = null;

  /**
   * Initialize the search index with Pokemon data
   */
  public initialize(pokemonData: Pokemon[]): void {
    this.fuse = new Fuse(pokemonData, fuseOptions);
  }

  /**
   * Search for Pokemon using fuzzy matching
   * @param query Search query
   * @param maxResults Maximum number of results to return (default: 8)
   * @returns Array of matching Pokemon
   */
  public search(query: string, maxResults: number = 8): Pokemon[] {
    if (!this.fuse || !query.trim() || maxResults <= 0) {
      return [];
    }

    const results = this.fuse.search(query.trim());
    
    // Extract Pokemon objects and limit results
    return results
      .slice(0, Math.max(1, maxResults)) // Ensure at least 1 result if available
      .map(result => result.item)
      .filter(pokemon => pokemon != null); // Defensive filter
  }

  /**
   * Get search statistics for debugging
   */
  public getSearchStats(query: string): { 
    query: string;
    resultCount: number;
    topScore?: number;
    threshold: number;
  } {
    if (!this.fuse || !query.trim()) {
      return { query, resultCount: 0, threshold: fuseOptions.threshold };
    }

    const results = this.fuse.search(query.trim());
    return {
      query,
      resultCount: results.length,
      topScore: results[0]?.score,
      threshold: fuseOptions.threshold,
    };
  }

  /**
   * Check if the search service is ready
   */
  public isReady(): boolean {
    return this.fuse !== null;
  }
}

// Export a singleton instance
export const fuzzySearchService = new FuzzySearchService();

/**
 * Enhanced search function that combines multiple approaches
 * @param pokemonData Array of Pokemon to search through
 * @param query Search query
 * @param maxResults Maximum results to return
 * @returns Promise<Pokemon[]>
 */
export async function enhancedPokemonSearch(
  pokemonData: Pokemon[],
  query: string,
  maxResults: number = 8
): Promise<Pokemon[]> {
  if (!query.trim()) {
    return [];
  }

  const normalizedQuery = query.toLowerCase().trim();
  const allResults: Pokemon[] = [];
  const seenIds = new Set<number>();

  // Initialize fuzzy search if not ready
  if (!fuzzySearchService.isReady() && pokemonData.length > 0) {
    fuzzySearchService.initialize(pokemonData);
  }

  // 1. First, find exact matches and close prefix matches
  const exactMatches = pokemonData.filter(pokemon => {
    const name = pokemon.name.toLowerCase();
    return name === normalizedQuery || name.startsWith(normalizedQuery);
  });

  // Debug logging can be enabled with localStorage.setItem('debug-fuzzy-search', 'true')
  if (normalizedQuery === 'meowth' && window.localStorage?.getItem('debug-fuzzy-search')) {
    console.log('🔍 Debugging Meowth search:');
    console.log('Total Pokemon data:', pokemonData.length);
    const meowthInData = pokemonData.filter(p => p.name.toLowerCase().includes('meowth'));
    console.log('Meowth variants in data:', meowthInData.map(p => p.name));
    console.log('Exact matches found:', exactMatches.map(p => p.name));
  }

  // Add exact matches first
  exactMatches.forEach(pokemon => {
    if (!seenIds.has(pokemon.id)) {
      allResults.push(pokemon);
      seenIds.add(pokemon.id);
    }
  });

  // 2. Then perform fuzzy search for remaining slots
  if (allResults.length < maxResults) {
    const fuzzyResults = fuzzySearchService.search(query, maxResults * 2); // Get more to filter
    
    fuzzyResults.forEach(pokemon => {
      if (!seenIds.has(pokemon.id) && allResults.length < maxResults) {
        allResults.push(pokemon);
        seenIds.add(pokemon.id);
      }
    });
  }

  // 3. Fallback to basic substring matching if still not enough results
  if (allResults.length < maxResults) {
    const substringResults = pokemonData.filter(pokemon => 
      !seenIds.has(pokemon.id) && 
      pokemon.name.toLowerCase().includes(normalizedQuery)
    );

    substringResults.slice(0, maxResults - allResults.length).forEach(pokemon => {
      allResults.push(pokemon);
      seenIds.add(pokemon.id);
    });
  }

  return allResults.slice(0, maxResults);
}
