/**
 * User Settings Service
 * 
 * Manages user settings with database + localStorage fallback pattern
 * Follows the same approach as dailyPuzzles.ts
 */

import { supabase } from './supabase';
import { UserSettings, DEFAULT_SETTINGS, getEffectiveTheme, applyTheme } from '@/types/settings';

const SETTINGS_STORAGE_KEY = 'pokedoku-settings';

/**
 * Get user settings from database (authenticated) or localStorage (fallback)
 */
export async function getUserSettings(): Promise<UserSettings> {
  try {
    // First try to get authenticated user's settings
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      const { data, error } = await supabase
        .from('user_settings')
        .select('settings')
        .eq('user_id', user.id)
        .single();

      if (!error && data) {
        console.log('✅ Loaded settings from database');
        const settings = { ...DEFAULT_SETTINGS, ...data.settings };
        applyThemeFromSettings(settings);
        return settings;
      }
    }

    // Fallback to localStorage for unauthenticated users
    const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
    
    if (stored) {
      const settings = { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
      console.log('🔄 Loaded settings from local storage');
      applyThemeFromSettings(settings);
      return settings;
    }

    // Return defaults and apply theme
    console.log('🎯 Using default settings');
    applyThemeFromSettings(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Error loading settings:', error);
    applyThemeFromSettings(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Save user settings to database (authenticated) or localStorage (fallback)
 */
export async function saveUserSettings(settings: UserSettings): Promise<boolean> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      // Save to database for authenticated users
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user.id,
          settings: settings,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      if (!error) {
        console.log('✅ Saved settings to database');
        applyThemeFromSettings(settings);
        return true;
      } else {
        console.error('Error saving settings to database:', error);
      }
    }

    // Fallback to localStorage for unauthenticated users or if database fails
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    console.log('💾 Saved settings to local storage');
    applyThemeFromSettings(settings);
    return true;
  } catch (error) {
    console.error('Failed to save settings:', error);
    return false;
  }
}

/**
 * Reset settings to defaults
 */
export async function resetUserSettings(): Promise<boolean> {
  return await saveUserSettings(DEFAULT_SETTINGS);
}

/**
 * Migrate settings from localStorage to database when user signs in
 */
export async function migrateSettingsToDatabase(): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return;

    // Check if user already has settings in database
    const { data: existingSettings } = await supabase
      .from('user_settings')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (existingSettings) return; // Already migrated

    // Get settings from localStorage
    const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
    
    if (stored) {
      const localSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
      await saveUserSettings(localSettings);
      console.log('🔄 Migrated settings from localStorage to database');
    }
  } catch (error) {
    console.error('Error migrating settings:', error);
  }
}

/**
 * Apply theme from settings
 */
function applyThemeFromSettings(settings: UserSettings): void {
  const effectiveTheme = getEffectiveTheme(settings.theme);
  applyTheme(effectiveTheme);
}

/**
 * Listen for system theme changes when using auto mode
 */
export function setupThemeListener(settings: UserSettings, onThemeChange: () => void): () => void {
  if (settings.theme !== 'auto' || typeof window === 'undefined') {
    return () => {}; // No cleanup needed
  }

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  
  const handleChange = () => {
    applyThemeFromSettings(settings);
    onThemeChange();
  };

  mediaQuery.addEventListener('change', handleChange);
  
  // Return cleanup function
  return () => mediaQuery.removeEventListener('change', handleChange);
}
