'use client';

import { useState } from 'react';
import { Settings, Image, BookOpen } from 'lucide-react';
import { useAuth } from './AuthProvider';
import AuthModal from './AuthModal';
import Link from 'next/link';
import SettingsModal from './SettingsModal';

export default function Header() {
  const { user, signOut, loading } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const handleSignOut = async () => {
    await signOut();
  };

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
              
              {/* Action Buttons */}
              <div className="flex items-center space-x-1">
                {/* Pokédex Button */}
                <Link href="/pokemon">
                  <button
                    className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                    title="Pokédex"
                  >
                    <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-label="Pokédex" />
                  </button>
                </Link>

                {/* Gallery Button - Only show for authenticated users */}
                <Link href="/gallery">
                  <button
                    className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                    title="Puzzle Gallery"
                  >
                    <Image className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-label="Gallery" />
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
            </div>
          ) : (
            <div className="flex items-center space-x-1">
              {/* Pokédex Button for non-authenticated users */}
              <Link href="/pokemon">
                <button
                  className="bg-white/20 hover:bg-white/40 text-white p-1.5 sm:p-2 rounded-md transition-all duration-200 backdrop-blur-sm border border-white/30 hover:border-white/50"
                  title="Pokédex"
                >
                  <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-label="Pokédex" />
                </button>
              </Link>

              {/* Settings Button for non-authenticated users */}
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