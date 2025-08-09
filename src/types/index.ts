export interface Pokemon {
  id: number;
  name: string;
  types: string[];
  generation: number;
  region: string;
  height: number; // decimeters
  weight: number; // hectograms
  stats: {
    hp: number;
    attack: number;
    defense: number;
    special_attack: number;
    special_defense: number;
    speed: number;
  };
  evolution_chain_id: number;
  evolution_stage: string;
  abilities: string[];
  hidden_ability: string;
  sprite_url: string;
  color: string;
  is_legendary: boolean;
  is_mythical: boolean;
  // Enhanced fields for varied constraints
  is_baby?: boolean;
  is_starter?: boolean;
  is_ultra_beast?: boolean;
  is_fossil?: boolean;
  can_evolve?: boolean;
  base_stat_total?: number;
}

export interface Constraint {
  type: 'pokemon_type' | 'region' | 'generation' | 'evolution_stage' | 'stat' | 'physical_trait' | 'ability' | 'special_category' | 'mechanics';
  value: string;
}

export interface Puzzle {
  id: string;
  date: Date;
  grid_size: '2x2' | '3x3' | '4x4';
  constraints: {
    rows: Constraint[];
    columns: Constraint[];
  };
  solution: number[][];
  created_by: 'system' | string;
  is_daily: boolean;
  validation_status: 'valid' | 'invalid' | 'pending';
}

export interface GameSession {
  id: string;
  user_id: string;
  puzzle_id: string;
  guesses: PokemonGuess[];
  start_time: Date;
  completion_time: Date | null;
  is_completed: boolean;
  final_score: {
    guess_count: number;
    time_seconds: number;
  };
}

export interface PokemonGuess {
  cell_row: number;
  cell_col: number;
  pokemon_id: number;
  is_correct: boolean;
  timestamp: Date;
}

export interface GridCell {
  pokemon: Pokemon | null;
  isSelected: boolean;
}