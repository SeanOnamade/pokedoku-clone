/**
 * Settings Context Provider
 * 
 * Provides settings state and actions throughout the app
 * Follows the same pattern as AuthProvider
 */

'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserSettings, DEFAULT_SETTINGS } from '@/types/settings';
import { 
  getUserSettings, 
  saveUserSettings, 
  resetUserSettings, 
  migrateSettingsToDatabase,
  setupThemeListener 
} from '@/lib/userSettings';
import { useAuth } from '@/components/AuthProvider';

interface SettingsContextType {
  settings: UserSettings;
  loading: boolean;
  updateSettings: (newSettings: Partial<UserSettings>) => Promise<boolean>;
  resetSettings: () => Promise<boolean>;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Load settings on mount and when auth state changes
  useEffect(() => {
    loadSettings();
  }, []);

  // Migrate settings when user signs in
  useEffect(() => {
    if (user) {
      migrateSettingsToDatabase();
    }
  }, [user]);

  // Setup theme listener for auto mode
  useEffect(() => {
    const cleanup = setupThemeListener(settings, () => {
      // Force re-render when system theme changes in auto mode
      setSettings(prev => ({ ...prev }));
    });

    return cleanup;
  }, [settings.theme]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const loadedSettings = await getUserSettings();
      setSettings(loadedSettings);
    } catch (error) {
      console.error('Failed to load settings:', error);
      setSettings(DEFAULT_SETTINGS);
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (newSettings: Partial<UserSettings>): Promise<boolean> => {
    const updatedSettings = { ...settings, ...newSettings };
    
    const success = await saveUserSettings(updatedSettings);
    
    if (success) {
      setSettings(updatedSettings);
    }
    
    return success;
  };

  const resetSettings = async (): Promise<boolean> => {
    const success = await resetUserSettings();
    
    if (success) {
      setSettings(DEFAULT_SETTINGS);
    }
    
    return success;
  };

  const refreshSettings = async (): Promise<void> => {
    await loadSettings();
  };

  const value: SettingsContextType = {
    settings,
    loading,
    updateSettings,
    resetSettings,
    refreshSettings
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextType {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
