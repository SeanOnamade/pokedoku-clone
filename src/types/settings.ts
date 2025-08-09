/**
 * User Settings Types
 * 
 * Defines the structure for user preferences and settings
 */

export type Theme = 'light' | 'dark' | 'auto';
export type GridSize = '2x2' | '3x3' | '4x4';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface UserSettings {
  // Game Preferences
  defaultDifficulty: Difficulty;
  defaultGridSize: GridSize;
  hintsEnabled: boolean;          // Option A: Complete disable when false
  hardGuessingMode: boolean;      // When true, no color hints for Pokemon selection, tracks wrong guesses
  
  // Display
  theme: Theme;
}

export const DEFAULT_SETTINGS: UserSettings = {
  // Game defaults (matching current behavior)
  defaultDifficulty: 'medium',
  defaultGridSize: '3x3',
  hintsEnabled: true,
  hardGuessingMode: false,        // Default to easy mode (current behavior)
  
  // Display defaults (intelligent auto-detection)
  theme: 'auto'
};

/**
 * Get the effective theme based on user preference and system settings
 */
export function getEffectiveTheme(userTheme: Theme): 'light' | 'dark' {
  if (userTheme === 'auto') {
    // Auto-detect system preference
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light'; // Default for SSR
  }
  return userTheme;
}

/**
 * Apply theme to document root
 */
export function applyTheme(theme: 'light' | 'dark'): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}
