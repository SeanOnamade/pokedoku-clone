/**
 * Settings Modal Component
 * 
 * Provides a clean interface for user preferences
 */

'use client';

import React, { useState } from 'react';
import { X, Settings as SettingsIcon, Monitor, Sun, Moon } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import { UserSettings, Theme, GridSize, Difficulty } from '@/types/settings';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { settings, loading, updateSettings, resetSettings } = useSettings();
  const [activeTab, setActiveTab] = useState<'game' | 'display'>('game');
  const [pendingSettings, setPendingSettings] = useState<UserSettings>(settings);
  const [saving, setSaving] = useState(false);

  // Update pending settings when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setPendingSettings(settings);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    const success = await updateSettings(pendingSettings);
    setSaving(false);
    
    if (success) {
      onClose();
    } else {
      // Could add error toast here
      console.error('Failed to save settings');
    }
  };

  const handleReset = async () => {
    setSaving(true);
    const success = await resetSettings();
    setSaving(false);
    
    if (success) {
      setPendingSettings(settings);
    }
  };

  const updatePendingSetting = <K extends keyof UserSettings>(
    key: K, 
    value: UserSettings[K]
  ) => {
    setPendingSettings(prev => ({ ...prev, [key]: value }));
  };

  const getThemeIcon = (theme: Theme) => {
    switch (theme) {
      case 'light': return <Sun className="w-4 h-4" />;
      case 'dark': return <Moon className="w-4 h-4" />;
      case 'auto': return <Monitor className="w-4 h-4" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="settings-modal rounded-2xl max-w-md w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b" style={{ borderColor: 'var(--border-secondary)' }}>
          <div className="flex items-center gap-3">
            <SettingsIcon className="w-6 h-6" style={{ color: 'var(--text-primary)' }} />
            <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-opacity-10 hover:bg-gray-500 transition-colors"
          >
            <X className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b" style={{ borderColor: 'var(--border-secondary)' }}>
          <button
            onClick={() => setActiveTab('game')}
            className={`settings-tab flex-1 px-6 py-3 text-sm font-medium ${
              activeTab === 'game' ? 'active' : ''
            }`}
          >
            🎮 Game
          </button>
          <button
            onClick={() => setActiveTab('display')}
            className={`settings-tab flex-1 px-6 py-3 text-sm font-medium ${
              activeTab === 'display' ? 'active' : ''
            }`}
          >
            🎨 Display
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {activeTab === 'game' && (
            <div className="space-y-6">
              {/* Default Difficulty */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Default Difficulty
                </label>
                <select
                  value={pendingSettings.defaultDifficulty}
                  onChange={(e) => updatePendingSetting('defaultDifficulty', e.target.value as Difficulty)}
                  className="settings-input w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
                <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                  Default difficulty for new random puzzles
                </p>
              </div>

              {/* Default Grid Size */}
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Default Grid Size
                </label>
                <select
                  value={pendingSettings.defaultGridSize}
                  onChange={(e) => updatePendingSetting('defaultGridSize', e.target.value as GridSize)}
                  className="settings-input w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2"
                >
                  <option value="2x2">2×2 (Beginner)</option>
                  <option value="3x3">3×3 (Standard)</option>
                  <option value="4x4">4×4 (Expert)</option>
                </select>
                <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                  Default grid size when opening the app
                </p>
              </div>

              {/* Hints Toggle */}
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      Disable Hints (Hard Mode)
                    </label>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                      When enabled, hint button will be unavailable
                    </p>
                  </div>
                  <button
                    onClick={() => updatePendingSetting('hintsEnabled', !pendingSettings.hintsEnabled)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      pendingSettings.hintsEnabled ? 'bg-gray-400' : 'bg-red-500'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        pendingSettings.hintsEnabled ? 'translate-x-1' : 'translate-x-6'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Hard Guessing Mode Toggle */}
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      Hard Guessing Mode
                    </label>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
                      No color hints when searching Pokémon, tracks wrong guesses for scoring
                    </p>
                  </div>
                  <button
                    onClick={() => updatePendingSetting('hardGuessingMode', !pendingSettings.hardGuessingMode)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      pendingSettings.hardGuessingMode ? 'bg-orange-500' : 'bg-gray-400'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        pendingSettings.hardGuessingMode ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'display' && (
            <div className="space-y-6">
              {/* Theme */}
              <div>
                <label className="block text-sm font-medium mb-3" style={{ color: 'var(--text-primary)' }}>
                  Theme
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['auto', 'light', 'dark'] as Theme[]).map((theme) => (
                    <button
                      key={theme}
                      onClick={() => updatePendingSetting('theme', theme)}
                      className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        pendingSettings.theme === theme
                          ? 'bg-blue-500 text-white'
                          : 'border border-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                      style={{
                        backgroundColor: pendingSettings.theme === theme ? '#3b82f6' : 'var(--bg-primary)',
                        borderColor: pendingSettings.theme === theme ? '#3b82f6' : 'var(--border-primary)',
                        color: pendingSettings.theme === theme ? 'white' : 'var(--text-primary)'
                      }}
                    >
                      {getThemeIcon(theme)}
                      <span className="capitalize">{theme}</span>
                    </button>
                  ))}
                </div>
                <p className="text-xs mt-2" style={{ color: 'var(--text-tertiary)' }}>
                  Auto follows your system preference
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t" style={{ borderColor: 'var(--border-secondary)' }}>
          <button
            onClick={handleReset}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium rounded-lg border transition-colors disabled:opacity-50"
            style={{
              borderColor: 'var(--border-primary)',
              color: 'var(--text-secondary)',
              backgroundColor: 'transparent'
            }}
          >
            Reset
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border transition-colors"
            style={{
              borderColor: 'var(--border-primary)',
              color: 'var(--text-secondary)',
              backgroundColor: 'transparent'
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
