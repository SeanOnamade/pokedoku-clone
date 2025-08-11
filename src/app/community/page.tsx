'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Filter, Play, Star, Users, Calendar, Zap } from 'lucide-react';
import { PuzzleSharingService, SharedPuzzle, SharedPuzzleFilters } from '../../lib/puzzleSharing';
import PlaySharedPuzzleModal from '../../components/puzzle-sharing/PlaySharedPuzzleModal';

export default function CommunityPage() {
  const router = useRouter();
  const [puzzles, setPuzzles] = useState<SharedPuzzle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<SharedPuzzleFilters>({
    sort_by: 'newest',
    limit: 20
  });
  const [showPlayModal, setShowPlayModal] = useState(false);
  const [selectedPuzzle, setSelectedPuzzle] = useState<SharedPuzzle | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadPuzzles();
  }, [filters]);

  const loadPuzzles = async () => {
    setLoading(true);
    try {
      let result: SharedPuzzle[];
      if (searchTerm.trim()) {
        result = await PuzzleSharingService.searchSharedPuzzles(searchTerm, filters);
      } else {
        result = await PuzzleSharingService.getSharedPuzzles(filters);
      }
      setPuzzles(result);
    } catch (error) {
      console.error('Failed to load puzzles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    await loadPuzzles();
  };

  const handlePlayPuzzle = (puzzle: SharedPuzzle) => {
    // Navigate to a shared puzzle play page or start the puzzle directly
    // For now, let's store it in sessionStorage and navigate to the main page
    sessionStorage.setItem('sharedPuzzle', JSON.stringify(puzzle));
    router.push('/');
  };

  const getSortIcon = (sortType: string) => {
    switch (sortType) {
      case 'newest': return <Calendar className="w-4 h-4" />;
      case 'popular': return <Users className="w-4 h-4" />;
      case 'highest_rated': return <Star className="w-4 h-4" />;
      case 'most_played': return <Zap className="w-4 h-4" />;
      default: return <Calendar className="w-4 h-4" />;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Community Puzzles
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Discover and play puzzles created by the community
          </p>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          {/* Search Bar */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search puzzles by title or description..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Search
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-white flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Sort By
                  </label>
                  <select
                    value={filters.sort_by}
                    onChange={(e) => setFilters({ ...filters, sort_by: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="newest">Newest First</option>
                    <option value="popular">Most Popular</option>
                    <option value="highest_rated">Highest Rated</option>
                    <option value="most_played">Most Played</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Grid Size
                  </label>
                  <select
                    value={filters.grid_size || ''}
                    onChange={(e) => setFilters({ ...filters, grid_size: e.target.value as any || undefined })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">All Sizes</option>
                    <option value="2x2">2x2</option>
                    <option value="3x3">3x3</option>
                    <option value="4x4">4x4</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={filters.featured_only || false}
                      onChange={(e) => setFilters({ ...filters, featured_only: e.target.checked || undefined })}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">Featured Only</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading puzzles...</p>
          </div>
        )}

        {/* Puzzle Grid */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {puzzles.map((puzzle) => (
              <div
                key={puzzle.id}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-shadow"
              >
                <div className="p-6">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-1 line-clamp-2">
                        {puzzle.title}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        by Anonymous
                      </p>
                    </div>
                    {puzzle.is_featured && (
                      <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-400 text-xs rounded-full">
                        Featured
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  {puzzle.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                      {puzzle.description}
                    </p>
                  )}

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">Grid:</span>
                      <span className="ml-1 font-medium text-gray-900 dark:text-white">{puzzle.grid_size}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">Plays:</span>
                      <span className="ml-1 font-medium text-gray-900 dark:text-white">{puzzle.play_count}</span>
                    </div>
                    {puzzle.total_ratings > 0 && (
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Rating:</span>
                        <span className="ml-1 font-medium text-gray-900 dark:text-white">
                          ⭐ {Math.round(puzzle.average_rating * 10) / 10}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">Created:</span>
                      <span className="ml-1 font-medium text-gray-900 dark:text-white">
                        {formatTimeAgo(puzzle.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handlePlayPuzzle(puzzle)}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4" />
                      Play
                    </button>
                    <button
                      onClick={() => {
                        setSelectedPuzzle(puzzle);
                        setShowPlayModal(true);
                      }}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                    >
                      Share Code: {puzzle.share_code}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && puzzles.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No puzzles found
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              {searchTerm ? 'Try adjusting your search terms or filters' : 'Be the first to share a puzzle with the community!'}
            </p>
          </div>
        )}
      </div>

      {/* Play Shared Puzzle Modal */}
      <PlaySharedPuzzleModal
        isOpen={showPlayModal}
        onClose={() => {
          setShowPlayModal(false);
          setSelectedPuzzle(null);
        }}
        onPlayPuzzle={handlePlayPuzzle}
      />
    </div>
  );
}
