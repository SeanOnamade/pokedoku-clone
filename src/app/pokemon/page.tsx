'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Pokemon } from '@/types';
import { getAllPokemon, searchPokemon, convertSupabasePokemonToPokemon, isDatabasePopulated } from '@/lib/supabase';
import { useDebounceCallback } from '@/hooks/useDebounce';
import Header from '@/components/Header';
import PokemonCard from './components/PokemonCard';
import PokemonCardSkeleton from './components/PokemonCardSkeleton';
import PokemonFilters from './components/PokemonFilters';
import PokemonModal from './components/PokemonModal';
import EmptyState from './components/EmptyState';
import { Search, Grid3X3, List, ChevronLeft, ChevronRight } from 'lucide-react';

export interface PokemonFilters {
  search?: string;
  types?: string[];
  generations?: number[];
  regions?: string[];
  evolutionStages?: string[];
  isLegendary?: boolean;
  isMythical?: boolean;
  sortBy?: 'id' | 'name' | 'generation' | 'base_stat_total';
  sortOrder?: 'asc' | 'desc';
}

const ITEMS_PER_PAGE = 24;

export default function PokemonBrowserPage() {
  // State management
  const [allPokemon, setAllPokemon] = useState<Pokemon[]>([]);
  const [filteredPokemon, setFilteredPokemon] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<PokemonFilters>({
    sortBy: 'name',
    sortOrder: 'asc'
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPokemon, setSelectedPokemon] = useState<Pokemon | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Filter and sort Pokemon based on current filters
  const applyFilters = useCallback((pokemon: Pokemon[], currentFilters: PokemonFilters): Pokemon[] => {
    let filtered = [...pokemon];

    // Apply type filter
    if (currentFilters.types && currentFilters.types.length > 0) {
      filtered = filtered.filter(p => 
        currentFilters.types!.some(type => 
          p.types.some(pokemonType => pokemonType.toLowerCase() === type.toLowerCase())
        )
      );
    }

    // Apply generation filter
    if (currentFilters.generations && currentFilters.generations.length > 0) {
      filtered = filtered.filter(p => 
        currentFilters.generations!.includes(p.generation)
      );
    }

    // Apply region filter
    if (currentFilters.regions && currentFilters.regions.length > 0) {
      filtered = filtered.filter(p => 
        currentFilters.regions!.some(region => region.toLowerCase() === p.region.toLowerCase())
      );
    }

    // Apply evolution stage filter
    if (currentFilters.evolutionStages && currentFilters.evolutionStages.length > 0) {
      filtered = filtered.filter(p => 
        currentFilters.evolutionStages!.some(stage => stage.toLowerCase() === p.evolution_stage.toLowerCase())
      );
    }

    // Apply legendary filter
    if (currentFilters.isLegendary !== undefined) {
      filtered = filtered.filter(p => p.is_legendary === currentFilters.isLegendary);
    }

    // Apply mythical filter
    if (currentFilters.isMythical !== undefined) {
      filtered = filtered.filter(p => p.is_mythical === currentFilters.isMythical);
    }

    // Apply sorting
    if (currentFilters.sortBy) {
      filtered.sort((a, b) => {
        let aValue: any, bValue: any;
        
        switch (currentFilters.sortBy) {
          case 'id':
            aValue = a.id;
            bValue = b.id;
            break;
          case 'name':
            aValue = a.name.toLowerCase();
            bValue = b.name.toLowerCase();
            break;
          case 'generation':
            aValue = a.generation;
            bValue = b.generation;
            break;
          case 'base_stat_total':
            aValue = a.base_stat_total || 0;
            bValue = b.base_stat_total || 0;
            break;
          default:
            return 0;
        }

        if (currentFilters.sortOrder === 'desc') {
          return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
        } else {
          return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
        }
      });
    }

    return filtered;
  }, []);

  // Load all Pokemon data on component mount
  useEffect(() => {
    const loadPokemonData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Check if Supabase database is available
        const isDbPopulated = await isDatabasePopulated();
        
        if (!isDbPopulated) {
          setError('Pokemon database is not available. Please try again later.');
          setLoading(false);
          return;
        }

        console.log('🚀 Loading complete Pokemon database...');
        
        // Get all Pokemon from Supabase
        const supabasePokemon = await getAllPokemon();
        const convertedPokemon: Pokemon[] = supabasePokemon.map(convertSupabasePokemonToPokemon);
        
        console.log(`⚡ Loaded ${convertedPokemon.length} Pokemon for browsing!`);
        
        // Apply initial sorting based on default filters
        const initialSorted = applyFilters(convertedPokemon, filters);
        
        setAllPokemon(convertedPokemon);
        setFilteredPokemon(initialSorted);
        
      } catch (err) {
        console.error('Error loading Pokemon data:', err);
        setError('Failed to load Pokemon data. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };

    loadPokemonData();
  }, [applyFilters, filters]);

  // Handle search with debouncing
  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      // No search query, show all Pokemon with current filters
      const filtered = applyFilters(allPokemon, filters);
      setFilteredPokemon(filtered);
      setCurrentPage(1);
      return;
    }

    setSearchLoading(true);

    try {
      console.log('🔍 Searching for Pokemon:', query);
      
      // Use enhanced fuzzy search
      const { enhancedPokemonSearch } = await import('@/lib/fuzzySearch');
      const searchResults = await enhancedPokemonSearch(allPokemon, query, 50);
      
      // Apply additional filters to search results
      const filtered = applyFilters(searchResults, filters);
      setFilteredPokemon(filtered);
      setCurrentPage(1);
      
      console.log(`⚡ Found ${filtered.length} Pokemon matching "${query}"`);
      
    } catch (err) {
      console.error('Search failed:', err);
      setError('Search failed. Please try again.');
    } finally {
      setSearchLoading(false);
    }
  }, [allPokemon, filters, applyFilters]);

  // Debounced search function
  const debouncedSearch = useDebounceCallback(performSearch, 300);

  // Handle search input change
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    debouncedSearch(query);
  };

  // Handle filter changes
  const handleFiltersChange = (newFilters: PokemonFilters) => {
    const updatedFilters = { ...filters, ...newFilters };
    setFilters(updatedFilters);
    
    // Re-apply filters to current data set
    if (searchQuery.trim()) {
      // If there's a search query, search again with new filters
      performSearch(searchQuery);
    } else {
      // Otherwise just filter the all Pokemon list
      const filtered = applyFilters(allPokemon, updatedFilters);
      setFilteredPokemon(filtered);
      setCurrentPage(1);
    }
  };

  // Pagination
  const totalPages = Math.ceil(filteredPokemon.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentPokemon = filteredPokemon.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <Header />
      
      <main className="px-3 sm:px-4 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto w-full">
          
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
              Pokédex
            </h1>
            <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>
              Browse and search through all {allPokemon.length} Pokémon
            </p>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search Pokémon..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 
                         bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100
                         focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              {searchLoading && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                </div>
              )}
            </div>
          </div>

          {/* Controls Bar - Sort, Filters, and View Toggle */}
          <div className="mb-6">
            {/* View Toggle - Top Right */}
            <div className="flex justify-end mb-4">
              <div className="flex items-center gap-2">
                <button
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'grid' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                }`}
                onClick={() => setViewMode('grid')}
                title="Grid View"
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'list' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                }`}
                onClick={() => setViewMode('list')}
                title="List View"
              >
                <List className="w-4 h-4" />
                                 </button>
               </div>
             </div>
            
            {/* Centered Filters */}
            <div className="w-full flex justify-center">
              <PokemonFilters
                filters={filters}
                onFiltersChange={handleFiltersChange}
                totalCount={filteredPokemon.length}
              />
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {Array.from({ length: 24 }, (_, i) => (
                <PokemonCardSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-12">
              <div className="text-red-500 text-lg mb-4">⚠️ {error}</div>
              <button 
                onClick={() => window.location.reload()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && filteredPokemon.length === 0 && (
            <EmptyState searchQuery={searchQuery} />
          )}

          {/* Pokemon Grid/List */}
          {!loading && !error && filteredPokemon.length > 0 && (
            <>
              <div className={
                viewMode === 'grid'
                  ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4"
                  : "space-y-2"
              }>
                {currentPokemon.map((pokemon) => (
                  <PokemonCard
                    key={pokemon.id}
                    pokemon={pokemon}
                    viewMode={viewMode}
                    onClick={() => setSelectedPokemon(pokemon)}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }

                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`px-3 py-2 text-sm rounded-md transition-colors ${
                            pageNum === currentPage 
                              ? 'bg-blue-600 text-white' 
                              : 'border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Results Summary */}
              <div className="mt-6 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                Showing {startIndex + 1}-{Math.min(endIndex, filteredPokemon.length)} of {filteredPokemon.length} Pokémon
                {searchQuery && ` matching "${searchQuery}"`}
              </div>
            </>
          )}
        </div>
      </main>

      {/* Pokemon Detail Modal */}
      {selectedPokemon && (
        <PokemonModal
          pokemon={selectedPokemon}
          onClose={() => setSelectedPokemon(null)}
        />
      )}
    </div>
  );
}
