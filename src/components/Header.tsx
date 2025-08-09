'use client';

import { useState } from 'react';
import { Settings } from 'lucide-react';
import { useAuth } from './AuthProvider';
import AuthModal from './AuthModal';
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
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Pokédoku</h1>
          <p className="text-blue-100 text-sm">Daily Pokémon puzzle</p>
        </div>

        <div className="flex items-center space-x-4">
          {/* Settings Button */}
          <button
            onClick={() => setShowSettingsModal(true)}
            className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-md transition-colors backdrop-blur-sm border border-white/20"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          {loading ? (
            <div className="text-blue-100">Loading...</div>
          ) : user ? (
            <div className="flex items-center space-x-3">
              <span className="text-blue-100">
                Welcome, {user.email?.split('@')[0]}!
              </span>
              <button
                onClick={handleSignOut}
                className="bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-md text-sm transition-colors backdrop-blur-sm"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-md text-sm transition-colors backdrop-blur-sm border border-white/20"
            >
              Sign In
            </button>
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