/**
 * Display name mappings for constraints that are too long for labels
 */
export const CONSTRAINT_DISPLAY_NAMES: { [key: string]: string } = {
  'Pseudo-Legendary': 'Pseudo-Leg',
  'pseudo-legendary': 'Pseudo-Leg',
  'Ultra-Beast': 'Ultra-Beast',
  'ultra-beast': 'Ultra-Beast'
};

/**
 * Get the display name for a constraint (shortened if needed for UI)
 */
export function getConstraintDisplayName(constraint: string): string {
  if (!constraint || typeof constraint !== 'string') {
    return constraint || '';
  }
  const normalized = constraint.trim();
  return CONSTRAINT_DISPLAY_NAMES[normalized] || constraint;
}

/**
 * Get the full constraint name for descriptions and internal use
 */
export function getConstraintFullName(constraint: string): string {
  if (!constraint || typeof constraint !== 'string') {
    return constraint || '';
  }
  return constraint.trim();
}
