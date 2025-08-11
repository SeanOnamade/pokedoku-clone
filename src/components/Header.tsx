'use client';

import { useState, useEffect, useRef } from 'react';
import { Settings, User, BookOpen, Menu, Users } from 'lucide-react';
import { useAuth } from './AuthProvider';
import AuthModal from './AuthModal';
import Link from 'next/link';
import SettingsModal from './SettingsModal';

export default function Header() {
  const { user, signOut, loading } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const handleSignOut = async () => {
    await signOut();
    setShowMobileMenu(false);
  };

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setShowMobileMenu(false);
      }
    };

    if (showMobileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showMobileMenu]);

  return (
    <header className="game-header">
      <div className="max-w-6xl mx-auto flex justify-between items-center px-4 sm:px-6">
        <Link href="/" className="hover:opacity-80 transition-opacity">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Pokédoku</h1>
            <p className="text-blue-100 text-xs sm:text-sm">Daily Pokémon puzzle</p>
          </div>
        </Link>

        <div className="flex items-center">
          {loading ? (
            <div className="text-blue-100 text-xs sm:text-sm">Loading...</div>
          ) : user ? (
            <div className="flex items-center space-x-1 sm:space-x-2">
              {/* User Initial */}
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-white/20 rounded-full flex items-center justify-center border border-white/30">
                <span className="text-white font-bold text-sm sm:text-base">
                  {user.email?.charAt(0).toUpperCase()}
                </span>
              </div>
              
              {/* Desktop Navigation */}
              <div className="hidden sm:flex items-center space-x-1">
                {/* Pokédex Button */}
                <Link href="/pokemon">
                  <button
                    className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                    title="Pokédex"
                  >
                    <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-label="Pokédex" />
                  </button>
                </Link>

                {/* Community Button */}
                <Link href="/community">
                  <button
                    className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                    title="Community Puzzles"
                  >
                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-label="Community" />
                  </button>
                </Link>

                {/* Profile Button */}
                <Link href="/profile">
                  <button
                    className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                    title="Profile & Achievements"
                  >
                    <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-label="Profile" />
                  </button>
                </Link>

                {/* Settings Button */}
                <button
                  onClick={() => setShowSettingsModal(true)}
                  className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                  title="Settings"
                >
                  <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>

                <button
                  onClick={handleSignOut}
                  className="bg-white/20 hover:bg-white/40 text-white px-2 py-1 sm:px-3 sm:py-1.5 rounded-md text-xs sm:text-sm transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50 font-medium"
                >
                  Sign Out
                </button>
              </div>

              {/* Mobile Menu */}
              <div className="sm:hidden relative" ref={mobileMenuRef}>
                <button
                  onClick={() => setShowMobileMenu(!showMobileMenu)}
                  className="bg-white/20 hover:bg-white/40 text-white p-1.5 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                  title="Menu"
                >
                  <Menu className="w-4 h-4" />
                </button>

                {showMobileMenu && (
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                    <div className="py-2">
                      <Link href="/pokemon" onClick={() => setShowMobileMenu(false)}>
                        <div className="flex items-center gap-3 px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <BookOpen className="w-4 h-4" />
                          <span>Pokédex</span>
                        </div>
                      </Link>
                      
                      <Link href="/community" onClick={() => setShowMobileMenu(false)}>
                        <div className="flex items-center gap-3 px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <Users className="w-4 h-4" />
                          <span>Community</span>
                        </div>
                      </Link>
                      
                      <Link href="/profile" onClick={() => setShowMobileMenu(false)}>
                        <div className="flex items-center gap-3 px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <User className="w-4 h-4" />
                          <span>Profile</span>
                        </div>
                      </Link>
                      
                      <button
                        onClick={() => {
                          setShowSettingsModal(true);
                          setShowMobileMenu(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left"
                      >
                        <Settings className="w-4 h-4" />
                        <span>Settings</span>
                      </button>
                      
                      <div className="border-t border-gray-200 dark:border-gray-700 my-2"></div>
                      
                      <button
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-3 px-4 py-3 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left"
                      >
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center space-x-1">
              {/* Desktop - Non-authenticated */}
              <div className="hidden sm:flex items-center space-x-1">
                <Link href="/pokemon">
                  <button
                    className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                    title="Pokédex"
                  >
                    <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-label="Pokédex" />
                  </button>
                </Link>

                <Link href="/community">
                  <button
                    className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                    title="Community Puzzles"
                  >
                    <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-label="Community" />
                  </button>
                </Link>

                <button
                  onClick={() => setShowSettingsModal(true)}
                  className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                  title="Settings"
                >
                  <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>

                <button
                  onClick={() => setShowAuthModal(true)}
                  className="bg-white/20 hover:bg-white/40 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-md text-xs sm:text-sm transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50 font-medium"
                >
                  Sign In
                </button>
              </div>

              {/* Mobile - Non-authenticated */}
              <div className="sm:hidden relative" ref={mobileMenuRef}>
                <button
                  onClick={() => setShowMobileMenu(!showMobileMenu)}
                  className="bg-white/20 hover:bg-white/40 text-white p-1.5 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                  title="Menu"
                >
                  <Menu className="w-4 h-4" />
                </button>

                {showMobileMenu && (
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                    <div className="py-2">
                      <Link href="/pokemon" onClick={() => setShowMobileMenu(false)}>
                        <div className="flex items-center gap-3 px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <BookOpen className="w-4 h-4" />
                          <span>Pokédex</span>
                        </div>
                      </Link>
                      
                      <Link href="/community" onClick={() => setShowMobileMenu(false)}>
                        <div className="flex items-center gap-3 px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          <Users className="w-4 h-4" />
                          <span>Community</span>
                        </div>
                      </Link>
                      
                      <button
                        onClick={() => {
                          setShowSettingsModal(true);
                          setShowMobileMenu(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left"
                      >
                        <Settings className="w-4 h-4" />
                        <span>Settings</span>
                      </button>
                      
                      <div className="border-t border-gray-200 dark:border-gray-700 my-2"></div>
                      
                      <button
                        onClick={() => {
                          setShowAuthModal(true);
                          setShowMobileMenu(false);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-left"
                      >
                        <span>Sign In</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <AuthModal 
        isOpen={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
      />
      
      <SettingsModal 
        isOpen={showSettingsModal} 
        onClose={() => setShowSettingsModal(false)} 
      />
    </header>
  );
}