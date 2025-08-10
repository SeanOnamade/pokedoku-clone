/**
 * Official Pokemon type colors for badges and constraints
 * Based on the official Pokemon type color scheme
 */

export interface TypeColorConfig {
  bg: string;
  text: string;
  border: string;
}

// Official Pokemon type colors
export const POKEMON_TYPE_COLORS: Record<string, TypeColorConfig> = {
  // Core Types
  normal: {
    bg: 'bg-[#A8A878]',
    text: 'text-white',
    border: 'border-[#A8A878]'
  },
  fire: {
    bg: 'bg-[#F08030]',
    text: 'text-white',
    border: 'border-[#F08030]'
  },
  water: {
    bg: 'bg-[#6890F0]',
    text: 'text-white',
    border: 'border-[#6890F0]'
  },
  electric: {
    bg: 'bg-[#F8D030]',
    text: 'text-white',
    border: 'border-[#F8D030]'
  },
  grass: {
    bg: 'bg-[#78C850]',
    text: 'text-white',
    border: 'border-[#78C850]'
  },
  ice: {
    bg: 'bg-[#98D8D8]',
    text: 'text-white',
    border: 'border-[#98D8D8]'
  },
  fighting: {
    bg: 'bg-[#C03028]',
    text: 'text-white',
    border: 'border-[#C03028]'
  },
  poison: {
    bg: 'bg-[#A040A0]',
    text: 'text-white',
    border: 'border-[#A040A0]'
  },
  ground: {
    bg: 'bg-[#E0C068]',
    text: 'text-white',
    border: 'border-[#E0C068]'
  },
  flying: {
    bg: 'bg-[#A890F0]',
    text: 'text-white',
    border: 'border-[#A890F0]'
  },
  psychic: {
    bg: 'bg-[#F85888]',
    text: 'text-white',
    border: 'border-[#F85888]'
  },
  bug: {
    bg: 'bg-[#A8B820]',
    text: 'text-white',
    border: 'border-[#A8B820]'
  },
  rock: {
    bg: 'bg-[#B8A038]',
    text: 'text-white',
    border: 'border-[#B8A038]'
  },
  ghost: {
    bg: 'bg-[#705898]',
    text: 'text-white',
    border: 'border-[#705898]'
  },
  dragon: {
    bg: 'bg-[#7038F8]',
    text: 'text-white',
    border: 'border-[#7038F8]'
  },
  dark: {
    bg: 'bg-[#705848]',
    text: 'text-white',
    border: 'border-[#705848]'
  },
  steel: {
    bg: 'bg-[#B8B8D0]',
    text: 'text-white',
    border: 'border-[#B8B8D0]'
  },
  fairy: {
    bg: 'bg-[#EE99AC]',
    text: 'text-white',
    border: 'border-[#EE99AC]'
  }
};

// Fallback colors for non-type constraints (regions, generations, etc.)
export const CONSTRAINT_COLORS: Record<string, TypeColorConfig> = {
  // Regions
  kanto: {
    bg: 'bg-red-500',
    text: 'text-white',
    border: 'border-red-500'
  },
  johto: {
    bg: 'bg-amber-500',
    text: 'text-white',
    border: 'border-amber-500'
  },
  hoenn: {
    bg: 'bg-emerald-500',
    text: 'text-white',
    border: 'border-emerald-500'
  },
  sinnoh: {
    bg: 'bg-blue-500',
    text: 'text-white',
    border: 'border-blue-500'
  },
  unova: {
    bg: 'bg-purple-500',
    text: 'text-white',
    border: 'border-purple-500'
  },
  kalos: {
    bg: 'bg-pink-500',
    text: 'text-white',
    border: 'border-pink-500'
  },
  alola: {
    bg: 'bg-orange-500',
    text: 'text-white',
    border: 'border-orange-500'
  },
  galar: {
    bg: 'bg-indigo-500',
    text: 'text-white',
    border: 'border-indigo-500'
  },
  paldea: {
    bg: 'bg-teal-500',
    text: 'text-white',
    border: 'border-teal-500'
  },
  hisui: {
    bg: 'bg-slate-500',
    text: 'text-white',
    border: 'border-slate-500'
  },
  
  // Generations
  'gen 1': {
    bg: 'bg-red-600',
    text: 'text-white',
    border: 'border-red-600'
  },
  'gen 2': {
    bg: 'bg-amber-600',
    text: 'text-white',
    border: 'border-amber-600'
  },
  'gen 3': {
    bg: 'bg-emerald-600',
    text: 'text-white',
    border: 'border-emerald-600'
  },
  'gen 4': {
    bg: 'bg-blue-600',
    text: 'text-white',
    border: 'border-blue-600'
  },
  'gen 5': {
    bg: 'bg-purple-600',
    text: 'text-white',
    border: 'border-purple-600'
  },
  'gen 6': {
    bg: 'bg-pink-600',
    text: 'text-white',
    border: 'border-pink-600'
  },
  'gen 7': {
    bg: 'bg-orange-600',
    text: 'text-white',
    border: 'border-orange-600'
  },
  'gen 8': {
    bg: 'bg-indigo-600',
    text: 'text-white',
    border: 'border-indigo-600'
  },
  'gen 9': {
    bg: 'bg-teal-600',
    text: 'text-white',
    border: 'border-teal-600'
  },
  
  // Special categories
  legendary: {
    bg: 'bg-yellow-500',
    text: 'text-black',
    border: 'border-yellow-500'
  },
  mythical: {
    bg: 'bg-purple-700',
    text: 'text-white',
    border: 'border-purple-700'
  },
  starter: {
    bg: 'bg-green-600',
    text: 'text-white',
    border: 'border-green-600'
  },
  baby: {
    bg: 'bg-pink-400',
    text: 'text-white',
    border: 'border-pink-400'
  },
  fossil: {
    bg: 'bg-stone-600',
    text: 'text-white',
    border: 'border-stone-600'
  },
  'ultra beast': {
    bg: 'bg-violet-600',
    text: 'text-white',
    border: 'border-violet-600'
  },
  
  // Evolution stages
  basic: {
    bg: 'bg-green-500',
    text: 'text-white',
    border: 'border-green-500'
  },
  first: {
    bg: 'bg-green-500',
    text: 'text-white',
    border: 'border-green-500'
  },
  second: {
    bg: 'bg-blue-500',
    text: 'text-white',
    border: 'border-blue-500'
  },
  final: {
    bg: 'bg-red-500',
    text: 'text-white',
    border: 'border-red-500'
  },
  
  // Default fallback
  default: {
    bg: 'bg-gray-500',
    text: 'text-white',
    border: 'border-gray-500'
  }
};

/**
 * Get color configuration for a Pokemon type
 */
export function getPokemonTypeColors(type: string): TypeColorConfig {
  const normalizedType = type.toLowerCase().trim();
  return POKEMON_TYPE_COLORS[normalizedType] || CONSTRAINT_COLORS.default;
}

/**
 * Get color configuration for any constraint (type, region, generation, etc.)
 */
export function getConstraintColors(constraint: string): TypeColorConfig {
  const normalizedConstraint = constraint.toLowerCase().trim();
  
  // First check if it's a Pokemon type
  if (POKEMON_TYPE_COLORS[normalizedConstraint]) {
    return POKEMON_TYPE_COLORS[normalizedConstraint];
  }
  
  // Then check other constraint types
  if (CONSTRAINT_COLORS[normalizedConstraint]) {
    return CONSTRAINT_COLORS[normalizedConstraint];
  }
  
  // Fallback to default
  return CONSTRAINT_COLORS.default;
}

/**
 * Get Tailwind CSS classes for a constraint badge
 */
export function getConstraintBadgeClasses(constraint: string): string {
  const colors = getConstraintColors(constraint);
  return `${colors.bg} ${colors.text} ${colors.border}`;
}

/**
 * Get legacy constraint color (for backward compatibility)
 * This function matches the old hash-based system but maps known types to official colors
 */
export function getConstraintColor(constraint: string, index?: number): string {
  // Handle undefined/null constraints
  if (!constraint || typeof constraint !== 'string') {
    return 'bg-gray-500';
  }
  
  const normalizedConstraint = constraint.toLowerCase().trim();
  
  // Map known Pokemon types to official colors
  const typeColorMap: Record<string, string> = {
    normal: 'bg-normal',
    fire: 'bg-fire',
    water: 'bg-water',
    electric: 'bg-electric',
    grass: 'bg-grass',
    ice: 'bg-ice',
    fighting: 'bg-fighting',
    poison: 'bg-poison',
    ground: 'bg-ground',
    flying: 'bg-flying',
    psychic: 'bg-psychic',
    bug: 'bg-bug',
    rock: 'bg-rock',
    ghost: 'bg-ghost',
    dragon: 'bg-dragon',
    dark: 'bg-dark',
    steel: 'bg-steel',
    fairy: 'bg-fairy'
  };
  
  // Return official color if it's a known type
  if (typeColorMap[normalizedConstraint]) {
    return typeColorMap[normalizedConstraint];
  }
  
  // For non-type constraints, use the old hash-based system for consistency
  const hash = constraint.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0);
  
  const fallbackColors = [
    'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-purple-500', 
    'bg-yellow-500', 'bg-pink-500', 'bg-indigo-500', 'bg-cyan-500',
    'bg-orange-500', 'bg-teal-500', 'bg-lime-500', 'bg-rose-500'
  ];
  
  return fallbackColors[Math.abs(hash) % fallbackColors.length];
}
