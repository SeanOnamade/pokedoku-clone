// Database row type for user_puzzle_completions table
export interface PuzzleCompletion {
  id: string;
  user_id: string;
  puzzle_type: 'daily' | 'random';
  daily_puzzle_id: number | null;
  grid_size: '2x2' | '3x3' | '4x4';
  completed_grid: any; // JSONB - the solved grid with Pokemon IDs
  row_constraints: any; // JSONB - row constraint data
  column_constraints: any; // JSONB - column constraint data
  completion_time: number; // milliseconds
  score: number;
  grade: string;
  hints_used: number;
  wrong_guesses: number;
  difficulty_score?: number;
  performance_percentage?: number;
  pokemon_used?: number[]; // Array of Pokemon IDs used in this puzzle
  completed_at: string; // ISO timestamp
  created_at: string; // ISO timestamp
  
  // Computed fields we might add
  formatted_completion_time?: string;
  relative_date?: string;
}

// For inserting new completions
export interface PuzzleCompletionInsert {
  user_id: string;
  puzzle_type: 'daily' | 'random';
  daily_puzzle_id?: number | null;
  grid_size: '2x2' | '3x3' | '4x4';
  completed_grid: any;
  row_constraints: any;
  column_constraints: any;
  completion_time: number;
  score: number;
  grade: string;
  hints_used?: number;
  wrong_guesses?: number;
  difficulty_score?: number;
  performance_percentage?: number;
  pokemon_used?: number[]; // Array of Pokemon IDs used in this puzzle
}

// Gallery filter options
export interface GalleryFilters {
  puzzleType?: 'daily' | 'random' | 'all';
  gridSize?: '2x2' | '3x3' | '4x4' | 'all';
  grade?: 'S+' | 'S' | 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'all';
  dateRange?: {
    from: Date;
    to: Date;
  };
}

// Gallery pagination
export interface GalleryPagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

// API response for gallery data
export interface GalleryResponse {
  completions: PuzzleCompletion[];
  pagination: GalleryPagination;
}

// Grid cell data for the mini preview
export interface GridCellPreview {
  pokemon?: {
    id: number;
    name: string;
    sprite_url: string;
  };
  isEmpty: boolean;
  row: number;
  col: number;
}

// Mini grid preview data
export interface MiniGridData {
  size: '2x2' | '3x3' | '4x4';
  cells: GridCellPreview[][];
  rowConstraints: string[];
  columnConstraints: string[];
}
