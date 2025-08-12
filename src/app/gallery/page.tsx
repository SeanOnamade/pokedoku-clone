'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/ui/button';
import { getUserPuzzleCompletions, getUserGalleryStats } from '@/lib/galleryService';
import { GalleryFilters, GalleryResponse, PuzzleCompletion } from '@/types/gallery';
import PuzzleCard from './components/PuzzleCard';
import PuzzleCardSkeleton from './components/PuzzleCardSkeleton';
import EmptyState from './components/EmptyState';
import FilterBar from './components/FilterBar';
import Header from '@/components/Header';
import { ChevronLeft, ChevronRight, Trophy, Calendar, Grid3X3, Star, Image } from 'lucide-react';
import Link from 'next/link';

export default function GalleryPage() {
  const { user } = useAuth();
  const [galleryData, setGalleryData] = useState<GalleryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<GalleryFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [stats, setStats] = useState<any>(null);

  // Load gallery data
  const loadGalleryData = async (page: number = 1, newFilters: GalleryFilters = filters) => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const data = await getUserPuzzleCompletions(newFilters, page, 12);
      if (data) {
        setGalleryData(data);
        setCurrentPage(page);
      } else {
        setError('Failed to load puzzle gallery');
      }
    } catch (err) {
      console.error('Error loading gallery:', err);
      setError('Failed to load puzzle gallery');
    } finally {
      setLoading(false);
    }
  };

  // Load user stats
  const loadStats = async () => {
    if (!user) return;

    try {
      const userStats = await getUserGalleryStats();
      setStats(userStats);
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  };

  // Initial load
  useEffect(() => {
    if (user) {
      loadGalleryData(1, {});
      loadStats();
    } else {
      setLoading(false);
    }
  }, [user?.id]); // Use user.id instead of user object to prevent unnecessary re-renders

  // Handle filter changes
  const handleFilterChange = (newFilters: GalleryFilters) => {
    setFilters(newFilters);
    loadGalleryData(1, newFilters);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    loadGalleryData(page, filters);
  };

  // Not authenticated
  if (!user) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <Header />
        <main className="px-3 sm:px-4 py-6 sm:py-8">
          <div className="max-w-5xl mx-auto w-full">
            <div className="container mx-auto px-4 py-16">
              <div className="text-center max-w-md mx-auto">
                <div className="text-6xl mb-6">🔒</div>
                <h1 className="text-3xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                  Puzzle Gallery
                </h1>
                <p className="mb-8" style={{ color: 'var(--text-secondary)' }}>
                  Sign in to view your completed puzzles and track your progress!
                </p>
                <Link href="/">
                  <Button>
                    Back to Puzzles
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-primary)' }}>
      <Header />
      <main className="px-3 sm:px-4 py-6 sm:py-8">
        <div className="max-w-5xl mx-auto w-full">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }} >
            <Image className="w-8 h-8 inline mr-3" aria-label="Gallery" />
            Puzzle Gallery
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Your completed puzzle collection
          </p>
        </div>

        {/* Stats Row */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="rounded-lg p-4 text-center shadow-md" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Trophy className="w-6 h-6 mx-auto mb-2 text-yellow-500" />
              <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {stats.totalCompleted}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Total Completed
              </div>
            </div>
            <div className="rounded-lg p-4 text-center shadow-md" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Calendar className="w-6 h-6 mx-auto mb-2 text-blue-500" />
              <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {stats.dailyCompleted}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Daily Puzzles
              </div>
            </div>
            <div className="rounded-lg p-4 text-center shadow-md" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Grid3X3 className="w-6 h-6 mx-auto mb-2 text-purple-500" />
              <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {stats.randomCompleted}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Random Puzzles
              </div>
            </div>
            <div className="rounded-lg p-4 text-center shadow-md" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Star className="w-6 h-6 mx-auto mb-2 text-green-500" />
              <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {stats.averageScore.toLocaleString()}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Avg Score
              </div>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <FilterBar filters={filters} onFiltersChange={handleFilterChange} />

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <PuzzleCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-16">
            <div className="text-red-500 mb-4">
              <svg className="w-12 h-12 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <p className="text-gray-600 dark:text-gray-300">{error}</p>
            <Button 
              onClick={() => loadGalleryData(currentPage, filters)} 
              className="mt-4"
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && galleryData && galleryData.completions.length === 0 && (
          <EmptyState 
            type={filters.puzzleType === 'daily' ? 'daily' : 
                  filters.puzzleType === 'random' ? 'random' : 
                  filters.grade && filters.grade !== 'all' ? 'grades' :
                  Object.keys(filters).length > 0 ? 'filtered' : 'all'}
            filterType={filters.grade}
          />
        )}

        {/* Gallery Grid */}
        {!loading && !error && galleryData && galleryData.completions.length > 0 && (
          <>
            {/* Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {galleryData.completions.map((completion) => (
                <PuzzleCard 
                  key={completion.id} 
                  completion={completion} 
                />
              ))}
            </div>

            {/* Pagination */}
            {galleryData.pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-4">
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="flex items-center gap-2"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>
                
                <span className="text-gray-600 dark:text-gray-300">
                  Page {galleryData.pagination.page} of {galleryData.pagination.totalPages}
                </span>
                
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= galleryData.pagination.totalPages}
                  className="flex items-center gap-2"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </>
        )}
        </div>
      </main>
    </div>
  );
}
