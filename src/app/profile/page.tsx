'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { Button } from '@/components/ui/button';
import { getUserPuzzleCompletions, getUserGalleryStats } from '@/lib/galleryService';
import { AchievementService, Achievement, UserAchievementProgress } from '@/lib/achievements';
import { GalleryFilters, GalleryResponse } from '@/types/gallery';
import PuzzleCard from '../gallery/components/PuzzleCard';
import PuzzleCardSkeleton from '../gallery/components/PuzzleCardSkeleton';
import EmptyState from '../gallery/components/EmptyState';
import FilterBar from '../gallery/components/FilterBar';
import Header from '@/components/Header';
import { ChevronLeft, ChevronRight, Trophy, Calendar, Grid3X3, Star, Image, User, Target, Award, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/toast';

interface TabType {
  id: 'overview' | 'gallery' | 'achievements';
  label: string;
  icon: React.ComponentType<any>;
}

const tabs: TabType[] = [
  { id: 'overview', label: 'Overview', icon: User },
  { id: 'gallery', label: 'Gallery', icon: Image },
  { id: 'achievements', label: 'Achievements', icon: Trophy },
];

export default function ProfilePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'overview' | 'gallery' | 'achievements'>('overview');
  
  // Gallery state
  const [galleryData, setGalleryData] = useState<GalleryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<GalleryFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [stats, setStats] = useState<any>(null);

  // Achievement state
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [userProgress, setUserProgress] = useState<UserAchievementProgress[]>([]);
  const [achievementStats, setAchievementStats] = useState<any>(null);
  const [achievementsLoading, setAchievementsLoading] = useState(true);
  const [showMobileDropdown, setShowMobileDropdown] = useState(false);

  // Close mobile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowMobileDropdown(false);
    };

    if (showMobileDropdown) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showMobileDropdown]);

  // Load data based on active tab
  useEffect(() => {
    if (!user?.id) return;

    if (activeTab === 'gallery' || activeTab === 'overview') {
      loadGalleryData();
      loadStats();
    }
    
    if (activeTab === 'achievements' || activeTab === 'overview') {
      loadAchievements();
    }
  }, [user?.id, activeTab]); // Use user.id instead of user object

  // Listen for achievement unlocks
  useEffect(() => {
    const handleAchievementUnlock = async (event: Event) => {
      const customEvent = event as CustomEvent;
      const { achievementIds } = customEvent.detail;
      
      // Get achievement details for toasts
      try {
        const allAchievements = await AchievementService.getAllAchievements();
        
        for (const achievementId of achievementIds) {
          const achievement = allAchievements.find(a => a.id === achievementId);
          if (achievement) {
            showToast({
              type: 'achievement',
              title: '🎉 Achievement Unlocked!',
              description: `${achievement.emoji} ${achievement.name}`,
              duration: 6000,
            });
          }
        }
        
        // Reload achievement data to show updates
        if (activeTab === 'achievements' || activeTab === 'overview') {
          loadAchievements();
        }
      } catch (error) {
        console.error('Error showing achievement toast:', error);
      }
    };

    // Handle achievement progress updates
    const handleAchievementProgress = async (event: Event) => {
      const customEvent = event as CustomEvent;
      const { achievementId, oldProgress, newProgress, totalRequired } = customEvent.detail;
      
      try {
        const allAchievements = await AchievementService.getAllAchievements();
        const achievement = allAchievements.find(a => a.id === achievementId);
        
        if (achievement) {
          const progressPercent = Math.round((newProgress / totalRequired) * 100);
          showToast({
            type: 'info',
            title: `📈 Progress Made!`,
            description: `${achievement.emoji} ${achievement.name}: ${newProgress}/${totalRequired} (${progressPercent}%)`,
            duration: 4000,
          });
        }
        
        // Reload achievement data to show updates
        if (activeTab === 'achievements' || activeTab === 'overview') {
          loadAchievements();
        }
      } catch (error) {
        console.error('Error showing progress toast:', error);
      }
    };

    window.addEventListener('achievementUnlocked', handleAchievementUnlock);
    window.addEventListener('achievementProgress', handleAchievementProgress);
    
    return () => {
      window.removeEventListener('achievementUnlocked', handleAchievementUnlock);
      window.removeEventListener('achievementProgress', handleAchievementProgress);
    };
  }, [activeTab]); // Remove showToast dependency to prevent unnecessary re-renders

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

  // Load achievements
  const loadAchievements = async () => {
    if (!user) return;

    setAchievementsLoading(true);
    try {
      const [allAchievements, progress, achStats] = await Promise.all([
        AchievementService.getAllAchievements(),
        AchievementService.getUserProgress(user.id),
        AchievementService.getAchievementStats(user.id)
      ]);

      setAchievements(allAchievements);
      setUserProgress(progress);
      setAchievementStats(achStats);
    } catch (err) {
      console.error('Error loading achievements:', err);
    } finally {
      setAchievementsLoading(false);
    }
  };

  // Handle filter changes for gallery
  const handleFilterChange = (newFilters: GalleryFilters) => {
    setFilters(newFilters);
    loadGalleryData(1, newFilters);
  };

  // Handle pagination for gallery
  const handlePageChange = (page: number) => {
    loadGalleryData(page, filters);
  };

  if (!user) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 pt-20">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">
              <h1 className="text-3xl font-bold mb-4">Profile</h1>
              <p className="text-gray-600 dark:text-gray-400 mb-8">
                Please sign in to view your profile and achievements.
              </p>
              <Button onClick={() => window.location.href = '/'}>
                Return Home
              </Button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 pt-20">
        <div className="container mx-auto px-4 py-8">
          
          {/* Profile Header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {user.email?.split('@')[0] || 'Pokemon Trainer'}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              {user.email}
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex justify-center mb-8">
            {/* Desktop Tab Navigation */}
            <div className="hidden sm:block">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-1 shadow-sm border border-gray-200 dark:border-gray-700 flex">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center justify-center gap-2 px-6 py-3 rounded-md transition-all duration-200 flex-1 min-w-0 ${
                        activeTab === tab.id
                          ? 'bg-blue-500 text-white shadow-md font-medium'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span className="whitespace-nowrap">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile Dropdown Navigation */}
            <div className="sm:hidden relative w-full max-w-xs">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMobileDropdown(!showMobileDropdown);
                }}
                className="w-full bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm border border-gray-200 dark:border-gray-700 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  {(() => {
                    const activeTabData = tabs.find(tab => tab.id === activeTab);
                    const Icon = activeTabData?.icon || User;
                    return (
                      <>
                        <Icon className="w-4 h-4 text-blue-500" />
                        <span className="font-medium text-gray-900 dark:text-white">
                          {activeTabData?.label}
                        </span>
                      </>
                    );
                  })()}
                </div>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showMobileDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {showMobileDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveTab(tab.id);
                          setShowMobileDropdown(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors first:rounded-t-lg last:rounded-b-lg ${
                          activeTab === tab.id
                            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                        }`}
                      >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        <span>{tab.label}</span>
                        {activeTab === tab.id && (
                          <div className="ml-auto w-2 h-2 bg-blue-500 rounded-full"></div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <OverviewTab stats={stats} achievementStats={achievementStats} />
          )}

          {activeTab === 'gallery' && (
            <GalleryTab
              galleryData={galleryData}
              loading={loading}
              error={error}
              filters={filters}
              currentPage={currentPage}
              onFilterChange={handleFilterChange}
              onPageChange={handlePageChange}
            />
          )}

          {activeTab === 'achievements' && (
            <AchievementsTab
              achievements={achievements}
              userProgress={userProgress}
              loading={achievementsLoading}
              stats={achievementStats}
            />
          )}
        </div>
      </div>
    </>
  );
}

// Overview Tab Component
function OverviewTab({ stats, achievementStats }: { stats: any; achievementStats: any }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {/* Puzzle Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
            <Grid3X3 className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Puzzle Stats
          </h3>
        </div>
        {stats ? (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Total Completed:</span>
              <span className="font-medium">{stats.totalCompleted}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Daily Puzzles:</span>
              <span className="font-medium">{stats.dailyCompleted}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Random Puzzles:</span>
              <span className="font-medium">{stats.randomCompleted}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Average Score:</span>
              <span className="font-medium">{stats.averageScore}</span>
            </div>
          </div>
        ) : (
          <div className="text-gray-500">Loading stats...</div>
        )}
      </div>

      {/* Achievement Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Achievements
          </h3>
        </div>
        {achievementStats ? (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Completed:</span>
              <span className="font-medium">{achievementStats.completed}/{achievementStats.total}</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${achievementStats.completion_percentage}%` }}
              ></div>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {achievementStats.completion_percentage}% complete
            </div>
          </div>
        ) : (
          <div className="text-gray-500">Loading achievements...</div>
        )}
      </div>

      {/* Personal Bests */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center">
            <Star className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Personal Bests
          </h3>
        </div>
        {stats ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Best Score</div>
                <div className="font-semibold">{stats.bestScore || 'N/A'}</div>
              </div>
              <div className="text-2xl">🏆</div>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Fastest Time</div>
                <div className="font-semibold">
                  {stats.fastestTime !== null ? `${Math.floor(stats.fastestTime / 60000)}:${Math.floor((stats.fastestTime % 60000) / 1000).toString().padStart(2, '0')}` : 'N/A'}
                </div>
              </div>
              <div className="text-2xl">⚡</div>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Current Streak</div>
                <div className="font-semibold">{stats.currentStreak || 0} {(stats.currentStreak || 0) === 1 ? 'day' : 'days'}</div>
              </div>
              <div className="text-2xl">🔥</div>
            </div>
          </div>
        ) : (
          <div className="text-gray-500">Loading personal bests...</div>
        )}
      </div>
    </div>
  );
}

// Gallery Tab Component  
function GalleryTab({
  galleryData,
  loading,
  error,
  filters,
  currentPage,
  onFilterChange,
  onPageChange
}: {
  galleryData: GalleryResponse | null;
  loading: boolean;
  error: string | null;
  filters: GalleryFilters;
  currentPage: number;
  onFilterChange: (filters: GalleryFilters) => void;
  onPageChange: (page: number) => void;
}) {
  return (
    <div>
      <FilterBar filters={filters} onFiltersChange={onFilterChange} />
      
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
          <p className="text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <PuzzleCardSkeleton key={i} />
          ))}
        </div>
      ) : galleryData && galleryData.completions.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {galleryData.completions.map((completion) => (
              <PuzzleCard
                key={completion.id}
                completion={completion}
              />
            ))}
          </div>

          {/* Pagination */}
          {galleryData.pagination.totalPages > 1 && (
            <div className="flex justify-center items-center gap-4">
              <Button
                variant="outline"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Previous
              </Button>
              
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Page {currentPage} of {galleryData.pagination.totalPages}
              </span>
              
              <Button
                variant="outline"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === galleryData.pagination.totalPages}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState type="all" />
      )}
    </div>
  );
}

// Achievements Tab Component
function AchievementsTab({
  achievements,
  userProgress,
  loading,
  stats
}: {
  achievements: Achievement[];
  userProgress: UserAchievementProgress[];
  loading: boolean;
  stats: any;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-gray-200 dark:border-gray-700 animate-pulse">
            <div className="h-16 w-16 bg-gray-300 dark:bg-gray-600 rounded-lg mb-4"></div>
            <div className="h-6 bg-gray-300 dark:bg-gray-600 rounded mb-2"></div>
            <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded mb-4"></div>
            <div className="h-2 bg-gray-300 dark:bg-gray-600 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  // Create progress map for easy lookup
  const progressMap = new Map(userProgress.map(p => [p.achievement_id, p]));

  // Group achievements by category
  const groupedAchievements = achievements.reduce((acc, achievement) => {
    if (!acc[achievement.category]) {
      acc[achievement.category] = [];
    }
    acc[achievement.category].push(achievement);
    return acc;
  }, {} as Record<string, Achievement[]>);

  return (
    <div className="space-y-8">
      {/* Achievement Stats */}
      {stats && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 rounded-xl p-6 shadow-lg border border-blue-200 dark:border-gray-600">
          <h3 className="text-xl font-semibold mb-6 text-gray-900 dark:text-white flex items-center">
            <Trophy className="w-6 h-6 mr-2 text-yellow-500" />
            Achievement Progress
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-500 mb-1">{stats.completed}</div>
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-400 mb-1">{stats.total - stats.completed}</div>
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Remaining</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-500 mb-1">{stats.completion_percentage}%</div>
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Progress</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-500 mb-1">{stats.rarity_breakdown.legendary || 0}</div>
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400">Legendary</div>
            </div>
          </div>
          <div className="mt-6">
            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 overflow-hidden shadow-inner">
              <div 
                className="h-3 rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-yellow-500 transition-all duration-1000 ease-out shadow-lg"
                style={{ width: `${stats.completion_percentage}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {/* Achievement Categories */}
      {Object.entries(groupedAchievements).map(([category, categoryAchievements]) => (
        <div key={category}>
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white capitalize">
            {category} Achievements
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categoryAchievements.map((achievement) => {
              const progress = progressMap.get(achievement.id);
              const isCompleted = progress?.completed_at;
              const currentProgress = progress?.current_progress || 0;
              const progressPercentage = Math.round((currentProgress / achievement.total_required) * 100);
              
              return (
                <div
                  key={achievement.id}
                  className={`bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border-2 transition-all duration-300 transform hover:scale-105 ${
                    isCompleted
                      ? 'border-yellow-400 dark:border-yellow-500 bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/30 dark:to-orange-900/30 shadow-yellow-200 dark:shadow-yellow-800/50'
                      : 'border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-xl'
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`text-5xl transition-all duration-300 ${
                      isCompleted ? 'grayscale-0 drop-shadow-lg' : 'grayscale opacity-60'
                    }`}>
                      {achievement.emoji}
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow-sm ${
                      achievement.rarity === 'legendary' ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white' :
                      achievement.rarity === 'epic' ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' :
                      achievement.rarity === 'rare' ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white' :
                      'bg-gradient-to-r from-gray-400 to-gray-500 text-white'
                    }`}>
                      {achievement.rarity}
                    </div>
                  </div>
                  
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                    {achievement.name}
                    {isCompleted && <Award className="w-4 h-4 inline ml-2 text-yellow-500" />}
                  </h4>
                  
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {achievement.description}
                  </p>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400 font-medium">Progress</span>
                      <span className={`font-bold ${isCompleted ? 'text-yellow-600 dark:text-yellow-400' : 'text-blue-600 dark:text-blue-400'}`}>
                        {currentProgress} / {achievement.total_required}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden shadow-inner">
                      <div 
                        className={`h-3 rounded-full transition-all duration-500 ease-out ${
                          isCompleted ? 'bg-gradient-to-r from-yellow-400 to-orange-500 shadow-lg' : 'bg-gradient-to-r from-blue-500 to-cyan-500'
                        }`}
                        style={{ width: `${Math.min(progressPercentage, 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className={`text-xs font-medium ${isCompleted ? 'text-yellow-600 dark:text-yellow-400' : 'text-blue-600 dark:text-blue-400'}`}>
                        {progressPercentage}% Complete
                      </div>
                      {isCompleted && progress?.completed_at && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                          🎉 {new Date(progress.completed_at).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
