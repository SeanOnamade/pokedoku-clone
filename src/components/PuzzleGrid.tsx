'use client';

import { useState, useEffect, useRef } from 'react';
import { Pokemon, GridCell } from '@/types';
import PokemonSelector from './PokemonSelector';
import ConstraintPopup from './ConstraintPopup';
import { puzzleGenerator, GeneratedPuzzle } from '@/lib/puzzleGenerator';
import { ConstraintEngine } from '@/lib/constraints';
import { getAllPokemon, convertSupabasePokemonToPokemon } from '@/lib/supabase';
import { DifficultyLevel, DifficultyAnalyzer, PuzzleDifficultyAnalysis } from '@/lib/difficultySystem';
import { calculatePuzzleScore, calculatePerformancePercentage, type ScoringFactors, type ScoreBreakdown, getGradeColor } from '@/lib/scoring';
import { savePuzzleCompletion } from '@/lib/galleryService';
import { getConstraintDisplayName } from '@/lib/constraintDisplay';
import { RotateCcw, Share2 } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import { getConstraintColor } from '@/lib/pokemonTypeColors';
import SharePuzzleModal from './puzzle-sharing/SharePuzzleModal';
import { SharedPuzzle, PuzzleSharingService } from '@/lib/puzzleSharing';

// Interface for the puzzle data that PuzzleGrid expects
interface DailyPuzzleData {
  rowConstraints: string[];
  colConstraints: string[];
  difficulty?: number | string;
}

export interface PuzzleCompletionData {
  grid: GridCell[][];
  completionTime: number; // in seconds
  totalGuesses: number;
  wrongGuesses: number;
  hintsUsed: number;
  difficultyAnalysis?: PuzzleDifficultyAnalysis | null;
  isHardMode: boolean;
}

interface PuzzleGridProps {
  size: '2x2' | '3x3' | '4x4';
  puzzle?: DailyPuzzleData | null;
  sharedPuzzle?: SharedPuzzle | null; // New prop for shared puzzles
  initialGrid?: GridCell[][];
  onGridChange?: (grid: GridCell[][]) => void;
  onPuzzleComplete?: (data: PuzzleCompletionData) => void;
  onHintUsed?: () => void;
  onReplay?: () => void; // Function to restart puzzle with empty grid
  readonly?: boolean;
  isDailyMode?: boolean; // Disable difficulty and new puzzle controls
  isSharedMode?: boolean; // New prop to indicate shared puzzle mode
  // Props for daily mode timing override
  externalStartTime?: number;
  externalCurrentTime?: number;
}

// Helper function to get label for numeric difficulty
const getDifficultyLabel = (difficulty: number): string => {
  if (difficulty <= 0.4) return 'Easy';
  if (difficulty <= 0.7) return 'Medium';
  return 'Hard';
};

// Helper function to convert any difficulty to DifficultyLevel
const getDifficultyLevel = (difficulty: number | string): DifficultyLevel => {
  if (typeof difficulty === 'string') {
    return difficulty as DifficultyLevel;
  }
  
  if (difficulty <= 0.4) return 'easy';
  if (difficulty <= 0.7) return 'medium';
  return 'hard';
};

export default function PuzzleGrid({ 
  size, 
  puzzle: providedPuzzle, 
  sharedPuzzle,
  initialGrid, 
  onGridChange, 
  onPuzzleComplete, 
  onHintUsed, 
  onReplay,
  readonly = false,
  isDailyMode = false,
  isSharedMode = false,
  externalStartTime,
  externalCurrentTime
}: PuzzleGridProps) {
  const { settings } = useSettings();
  const [grid, setGrid] = useState<GridCell[][]>([]);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [showPokemonSelector, setShowPokemonSelector] = useState(false);
  const [guessCount, setGuessCount] = useState(0);
  const [startTime, setStartTime] = useState(externalStartTime || Date.now());
  const [currentTime, setCurrentTime] = useState(externalCurrentTime || Date.now());
  const [isCompleted, setIsCompleted] = useState(false);
  const [completionTime, setCompletionTime] = useState<number | null>(null);
  const [currentPuzzle, setCurrentPuzzle] = useState<GeneratedPuzzle | null>(null);
  const [puzzleLoading, setPuzzleLoading] = useState(true);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [wrongGuesses, setWrongGuesses] = useState(0); // Track wrong guesses for scoring
  const [showHint, setShowHint] = useState<string | null>(null);
  const [hintMode, setHintMode] = useState(false); // Track if hint mode is active
  const [generationAttempts, setGenerationAttempts] = useState(0); // Track puzzle generation attempts
  const [currentDifficulty, setCurrentDifficulty] = useState<DifficultyLevel>(settings.defaultDifficulty);
  const [showDifficultySelector, setShowDifficultySelector] = useState(false);
  const [difficultyAnalysis, setDifficultyAnalysis] = useState<PuzzleDifficultyAnalysis | null>(null);
  const [showDifficultyInfo, setShowDifficultyInfo] = useState(false);
  const [completionScoreBreakdown, setCompletionScoreBreakdown] = useState<ScoreBreakdown | null>(null);
  const [showGradeExplanation, setShowGradeExplanation] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  
  // For shared puzzles, use the puzzle's grid size; otherwise use the size prop
  const effectiveGridSize = isSharedMode && currentPuzzle?.gridSize ? currentPuzzle.gridSize : size;
  const gridDimension = parseInt(effectiveGridSize.charAt(0));
  
  // Convert shared puzzle data to GeneratedPuzzle format
  const convertSharedPuzzleToGeneratedPuzzle = (sharedPuzzle: SharedPuzzle): GeneratedPuzzle => {
    return {
      gridSize: sharedPuzzle.grid_size,
      constraints: {
        rows: sharedPuzzle.constraints.rows,
        columns: sharedPuzzle.constraints.columns
      },
      difficulty: sharedPuzzle.difficulty_score ? 
        (sharedPuzzle.difficulty_score <= 0.4 ? 'easy' : 
         sharedPuzzle.difficulty_score <= 0.7 ? 'medium' : 'hard') : 'medium',
      difficultyAnalysis: undefined // We'll calculate this if needed
    };
  };
  
  // Grade explanation helper variables
  const idealTimes = { '2x2': 30, '3x3': 90, '4x4': 180 } as const; // seconds
  
  const difficultyRef = useRef<HTMLDivElement>(null);

  // Update difficulty when settings change (only for random puzzles)
  useEffect(() => {
    if (!isDailyMode && !providedPuzzle) {
      setCurrentDifficulty(settings.defaultDifficulty);
    }
  }, [settings.defaultDifficulty, isDailyMode, providedPuzzle]);

  // Generate puzzle when size, provided puzzle, or difficulty changes
  useEffect(() => {
    if (sharedPuzzle) {
      // Handle shared puzzle
      console.log('🎯 Loading shared puzzle:', sharedPuzzle.title);
      const convertedPuzzle = convertSharedPuzzleToGeneratedPuzzle(sharedPuzzle);
      setCurrentPuzzle(convertedPuzzle);
      setCurrentDifficulty(convertedPuzzle.difficulty);
      setPuzzleLoading(false);
      
      // Increment play count when puzzle is loaded
      const incrementPlayCount = async () => {
        try {
          await PuzzleSharingService.incrementPlayCount(sharedPuzzle.share_code);
          console.log('✅ Play count incremented for shared puzzle:', sharedPuzzle.share_code);
        } catch (error) {
          console.error('Failed to increment play count:', error);
          // Don't block loading if play count fails
        }
      };
      
      incrementPlayCount();
      
      // Calculate difficulty analysis for the shared puzzle
      const calculateSharedPuzzleAnalysis = async () => {
        try {
          const allPokemon = await getAllPokemon();
          const pokemonData = allPokemon.map(convertSupabasePokemonToPokemon);
          const analysis = await DifficultyAnalyzer.analyzePuzzleDifficulty(
            convertedPuzzle.constraints.rows, 
            convertedPuzzle.constraints.columns, 
            pokemonData
          );
          setDifficultyAnalysis(analysis);
        } catch (analysisError) {
          console.error('Failed to analyze shared puzzle difficulty:', analysisError);
          setDifficultyAnalysis(null);
        }
      };
      
      calculateSharedPuzzleAnalysis();
    } else if (providedPuzzle) {
      // Handle daily puzzle
      console.log('📅 Loading daily puzzle');
      const dailyPuzzle: GeneratedPuzzle = {
        gridSize: size, // Daily puzzles always use the size prop correctly
        constraints: {
          rows: providedPuzzle.rowConstraints,
          columns: providedPuzzle.colConstraints
        },
        difficulty: getDifficultyLevel(providedPuzzle.difficulty || settings.defaultDifficulty),
        difficultyAnalysis: undefined
      };
      setCurrentPuzzle(dailyPuzzle);
      setCurrentDifficulty(dailyPuzzle.difficulty);
      
      // Calculate difficulty analysis for the daily puzzle
      const calculateDailyPuzzleAnalysis = async () => {
        try {
          const allPokemon = await getAllPokemon();
          const pokemonData = allPokemon.map(convertSupabasePokemonToPokemon);
          const analysis = await DifficultyAnalyzer.analyzePuzzleDifficulty(
            dailyPuzzle.constraints.rows, 
            dailyPuzzle.constraints.columns, 
            pokemonData
          );
          setDifficultyAnalysis(analysis);
        } catch (analysisError) {
          console.error('Failed to analyze daily puzzle difficulty:', analysisError);
          setDifficultyAnalysis(null);
        }
      };
      
      calculateDailyPuzzleAnalysis();
      setPuzzleLoading(false);
    } else {
      // Generate new random puzzle with current difficulty preference
      generatePuzzle();
    }
  }, [size, providedPuzzle, sharedPuzzle]);

  // Initialize grid when puzzle changes
  useEffect(() => {
    if (currentPuzzle) {
      if (initialGrid && initialGrid.length > 0) {
        // Use provided initial grid (from saved daily puzzle state)
        setGrid(initialGrid);
      } else {
        // Create empty grid
        const emptyGrid: GridCell[][] = [];
    for (let i = 0; i < gridDimension; i++) {
          emptyGrid[i] = [];
      for (let j = 0; j < gridDimension; j++) {
            emptyGrid[i][j] = { pokemon: null, isSelected: false };
          }
        }
        setGrid(emptyGrid);
      }
    }
    
    // Reset game state when puzzle changes
    setSelectedCell(null);
    setShowPokemonSelector(false);
    setGuessCount(0);
    const now = externalStartTime || Date.now();
    setStartTime(now);
    setCurrentTime(externalCurrentTime || now);
    setIsCompleted(false);
    setCompletionTime(null);
    setHintsUsed(0);
    setShowHint(null);
    setHintMode(false);
    // Don't reset generation attempts here - keep them visible until new generation starts
  }, [currentPuzzle, gridDimension, initialGrid]);

  // Timer effect - only run if not using external timing
  useEffect(() => {
    if (!isCompleted && !externalCurrentTime) {
      const timer = setInterval(() => {
        setCurrentTime(Date.now());
      }, 100);
      return () => clearInterval(timer);
    }
    // No cleanup needed when completed, timer is already cleared
  }, [isCompleted, externalCurrentTime]);

  // Update currentTime when external timing is provided
  useEffect(() => {
    if (externalCurrentTime) {
      setCurrentTime(externalCurrentTime);
    }
  }, [externalCurrentTime]);

  // Close Pokemon selector when switching to hint mode
  useEffect(() => {
    if (!showPokemonSelector) {
      setHintMode(false);
    }
  }, [showPokemonSelector]);

  const generatePuzzle = async () => {
    try {
      setPuzzleLoading(true);
      setGenerationAttempts(0); // Reset attempts counter
      console.log(`🔄 Generating ${currentDifficulty} ${effectiveGridSize} puzzle...`);
      
      const puzzle = await puzzleGenerator.generateRandomPuzzle(effectiveGridSize, currentDifficulty);
      
      console.log('Generated puzzle:', puzzle);
      setCurrentPuzzle(puzzle);
      
      // Calculate difficulty analysis for the generated puzzle
      try {
        const allPokemon = await getAllPokemon();
        const pokemonData = allPokemon.map(convertSupabasePokemonToPokemon);
        const analysis = await DifficultyAnalyzer.analyzePuzzleDifficulty(
          puzzle.constraints.rows, 
          puzzle.constraints.columns, 
          pokemonData
        );
        setDifficultyAnalysis(analysis);
      } catch (analysisError) {
        console.error('Failed to analyze puzzle difficulty:', analysisError);
        setDifficultyAnalysis(null);
      }
    } catch (error) {
      console.error('Failed to generate puzzle:', error);
      // Don't show the fallback puzzle automatically - let the user decide
    } finally {
      setPuzzleLoading(false);
    }
  };

  const handleReplayClick = () => {
    setCompletionScoreBreakdown(null); // Clear score breakdown when replaying
    setShowGradeExplanation(false); // Reset explanation state
    
    if (isDailyMode && onReplay) {
      // For daily puzzles, use the provided replay function
      onReplay();
    } else {
      // For random puzzles, reset everything and generate a new puzzle
      const emptyGrid: GridCell[][] = [];
      for (let i = 0; i < gridDimension; i++) {
        emptyGrid[i] = [];
        for (let j = 0; j < gridDimension; j++) {
          emptyGrid[i][j] = { pokemon: null, isSelected: false };
        }
      }
      setGrid(emptyGrid);
      setSelectedCell(null);
      setGuessCount(0);
      setWrongGuesses(0);
      const now = externalStartTime || Date.now();
      setStartTime(now);
      setCurrentTime(externalCurrentTime || now);
      setIsCompleted(false);
      setCompletionTime(null);
      setHintsUsed(0);
      setShowHint(null);
      setHintMode(false);
      setDifficultyAnalysis(null);
      
      // Generate new puzzle immediately
      generatePuzzle();
    }
  };
  
  const handleCloseCompletionModal = () => {
    setCompletionScoreBreakdown(null);
    setShowGradeExplanation(false); // Reset explanation state
    // Note: Don't change isCompleted state - just hide the modal
  };

  const handleCellClick = (row: number, col: number) => {
    if (isCompleted || readonly) return; // Prevent interaction after completion or when readonly
    
    // If hint mode is active, get hint for this cell immediately
    if (hintMode) {
      handleHint(row, col); // This will handle clearing hint mode
      return; // Don't update selection state in hint mode
    }
    
    setSelectedCell([row, col]);
    setShowPokemonSelector(true);
  };

  const handlePokemonSelect = async (pokemon: Pokemon, isCorrect?: boolean) => {
    if (selectedCell) {
      const [row, col] = selectedCell;
      
      // Check if the Pokémon is already used in this puzzle
      const isPokemonAlreadyUsed = grid.some(gridRow =>
        gridRow.some(cell => cell.pokemon && cell.pokemon.id === pokemon.id)
      );
      
      if (isPokemonAlreadyUsed) {
        // Better UX: Show a temporary message instead of alert
        setShowHint(`❌ ${pokemon.name} is already used! Choose a different Pokémon.`);
        setTimeout(() => setShowHint(null), 3000);
        return; // Prevent selection
      }
      
      // Handle hard guessing mode wrong guesses
      if (settings.hardGuessingMode && isCorrect === false) {
        setWrongGuesses(prev => prev + 1);
        setGuessCount(prev => prev + 1); // Increment guess count for wrong guesses too
        setShowHint(`❌ Incorrect! Try again.`);
        setTimeout(() => setShowHint(null), 3000);
        return; // Don't place the Pokemon if it's wrong
      }

      // Create new grid with the selected Pokémon
      const newGrid = grid.map((gridRow, i) =>
          gridRow.map((cell, j) => ({
            ...cell,
            pokemon: i === row && j === col ? pokemon : cell.pokemon,
            isSelected: false
          }))
      );
      
      setGrid(newGrid);
      setGuessCount(prev => prev + 1);
      setSelectedCell(null);
      setShowPokemonSelector(false);
      
      // Notify parent component about the grid change
      if (onGridChange) {
        onGridChange(newGrid);
      }
      
      // Check if puzzle is completed
      const isComplete = newGrid.every(row => 
        row.every(cell => cell.pokemon !== null)
      );
      
      if (isComplete) {
        const completionTimeMs = Date.now() - startTime;
        const completionTimeSeconds = Math.floor(completionTimeMs / 1000);
        setCompletionTime(completionTimeMs);
        setIsCompleted(true);
        
        // Calculate score breakdown for display
        const scoringFactors: ScoringFactors = {
          gridSize: effectiveGridSize,
          difficultyAnalysis,
          difficultyScore: typeof currentPuzzle?.difficulty === 'number' ? currentPuzzle.difficulty : 0.5,
          totalGuesses: guessCount,
          wrongGuesses,
          hintsUsed,
          completionTime: completionTimeSeconds,
          isHardMode: settings.hardGuessingMode
        };
        
        const scoreBreakdown = calculatePuzzleScore(scoringFactors);
        setCompletionScoreBreakdown(scoreBreakdown);
        
        if (onPuzzleComplete) {
          // Pass comprehensive scoring data to external handler (e.g., daily puzzles)
          const scoringData = {
            grid: newGrid,
            completionTime: completionTimeSeconds,
            totalGuesses: guessCount,
            wrongGuesses,
            hintsUsed,
            difficultyAnalysis,
            isHardMode: settings.hardGuessingMode
          };
          onPuzzleComplete(scoringData);
        } else if (!isDailyMode && currentPuzzle) {
          // Save random puzzle completion to gallery
          await savePuzzleCompletion({
            puzzleType: 'random',
            dailyPuzzleId: null,
            gridSize: effectiveGridSize,
            completedGrid: newGrid,
            rowConstraints: currentPuzzle.constraints.rows,
            columnConstraints: currentPuzzle.constraints.columns,
            completionTime: completionTimeMs,
            score: scoreBreakdown.finalScore,
            grade: scoreBreakdown.grade,
            hintsUsed,
            wrongGuesses,
            difficultyScore: typeof currentPuzzle.difficulty === 'number' ? currentPuzzle.difficulty : 0.5,
            scoringFactors,
          });
        }
      }
    }
  };

  const getHintForCell = async (row: number, col: number): Promise<string> => {
    if (!currentPuzzle) return "No puzzle loaded";
    
    const rowConstraint = currentPuzzle.constraints.rows[row];
    const colConstraint = currentPuzzle.constraints.columns[col];
    
    console.log(`🔍 Getting hint for cell [${row},${col}] with constraints: "${rowConstraint}" + "${colConstraint}"`);
    
    try {
      // Get all Pokemon that satisfy both constraints
      const allSupabasePokemon = await getAllPokemon();
      const allPokemon = allSupabasePokemon.map(convertSupabasePokemonToPokemon);
      
      const allValidPokemon = allPokemon.filter((pokemon) => {
        const rowConstraintObj = ConstraintEngine.stringToConstraint(rowConstraint);
        const colConstraintObj = ConstraintEngine.stringToConstraint(colConstraint);
        const satisfiesRow = ConstraintEngine.validateConstraint(pokemon, rowConstraintObj);
        const satisfiesCol = ConstraintEngine.validateConstraint(pokemon, colConstraintObj);
        
        // Check if not already used in the grid
        const isAlreadyUsed = grid.some(gridRow =>
          gridRow.some(cell => cell.pokemon && cell.pokemon.id === pokemon.id)
        );
        
        return satisfiesRow && satisfiesCol && !isAlreadyUsed;
      });
      
      if (allValidPokemon.length > 0) {
        const randomValid = allValidPokemon[Math.floor(Math.random() * allValidPokemon.length)];
        return `💡 Try: ${randomValid.name.charAt(0).toUpperCase() + randomValid.name.slice(1)} (${randomValid.types.join('/')}) • ${allValidPokemon.length} valid options`;
      }
      
      return `❌ No valid Pokémon found for: ${rowConstraint} + ${colConstraint}`;
    } catch (error) {
      console.error('Error getting hint:', error);
      return "❌ Error loading hint";
    }
  };

  const handleHint = async (cellRow?: number, cellCol?: number) => {
    // Check if hints are disabled in settings
    if (!settings.hintsEnabled) {
      setShowHint("🚫 Hints are disabled in settings");
      setTimeout(() => setShowHint(null), 3000);
      return;
    }

    // If no coordinates provided, toggle hint mode
    if (cellRow === undefined || cellCol === undefined) {
      if (hintMode) {
        // If already in hint mode, deactivate it
        setHintMode(false);
        setShowHint(null);
        return;
      } else {
        // Not in hint mode, activate it
      setShowHint(null);
      setHintMode(true);
      setShowHint("💡 Click a cell to get a hint!");
      setTimeout(() => {
        if (hintMode) { // Only clear if still in hint mode
          setShowHint(null);
        }
      }, 3000);
      return;
      }
    }
    
    // We have coordinates, so provide the hint
    setShowHint("🔍 Getting hint...");
    try {
      const hint = await getHintForCell(cellRow, cellCol);
      setShowHint(hint);
      setHintsUsed(prev => prev + 1);
      
      // Notify parent component about hint usage
      if (onHintUsed) {
        onHintUsed();
      }
      
      // Clear hint after 8 seconds
      setTimeout(() => setShowHint(null), 8000);
    } catch (error) {
      console.error('Hint error:', error);
      setShowHint("❌ Error getting hint");
      setTimeout(() => setShowHint(null), 3000);
    } finally {
      // Always exit hint mode after getting a hint
      setHintMode(false);
    }
  };

  const getConstraintsForCell = (row: number, col: number): string[] => {
    if (!currentPuzzle) return [];
    return [
      currentPuzzle.constraints.rows[row],
      currentPuzzle.constraints.columns[col]
    ];
  };

  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const elapsedTime = currentTime - startTime;



  if (puzzleLoading) {
    return (
      <div className="flex flex-col items-center">
        <div className="grid-container">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-slate-600 mb-2">Generating new puzzle...</p>
              <p className="text-sm text-slate-500">Creating valid constraints...</p>
              <div className="mt-2 text-xs text-slate-600">
                {generationAttempts > 0 && `Attempt ${generationAttempts}`}
              </div>
              <div className="mt-4 bg-blue-50 rounded-lg p-3 max-w-xs">
                <p className="text-xs text-blue-600">
                  💡 Trying different combinations to ensure the puzzle is solvable
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentPuzzle) {
  return (
    <div className="flex flex-col items-center">
      <div className="grid-container">
          <div className="text-center py-8">
            <p className="text-slate-600 mb-4">Failed to generate puzzle</p>
            <button 
              onClick={generatePuzzle}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 sm:gap-8 max-w-7xl mx-auto w-full">
      {/* Sidebar - How to Play */}
      <div className="order-1 lg:order-2 w-full lg:w-80 lg:flex-shrink-0 lg:self-center">
        <div className="p-4 sm:p-6 bg-white rounded-xl sm:rounded-2xl shadow-lg border border-slate-200 text-center" style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-secondary)',
          boxShadow: 'var(--shadow-lg)'
        }}>
          <h3 className="text-base sm:text-lg font-bold text-slate-800 mb-2 sm:mb-3" style={{ color: 'var(--text-primary)' }}>
            How to Play
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mb-2 sm:mb-3" style={{ color: 'var(--text-secondary)' }}>
            Click any cell to select a Pokémon that matches both the row and column constraints.
          </p>
          <p className="text-xs text-slate-500 mb-3 sm:mb-4" style={{ color: 'var(--text-tertiary)' }}>
            Each cell needs a Pokémon that satisfies both requirements!
          </p>
          {!isDailyMode && (
            <div className="grid grid-cols-3 gap-2 sm:gap-3 text-xs sm:text-sm">
              <div className="bg-slate-50 rounded-lg p-2 sm:p-3" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                <p className="font-bold text-slate-800" style={{ color: 'var(--text-primary)' }}>Guesses</p>
                <p className="text-lg sm:text-xl font-bold text-blue-600">{guessCount}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-2 sm:p-3" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                <p className="font-bold text-slate-800" style={{ color: 'var(--text-primary)' }}>Time</p>
                <p className="text-lg sm:text-xl font-bold text-purple-600 whitespace-nowrap tabular-nums">
                  {isCompleted && completionTime !== null ? formatTime(completionTime) : formatTime(elapsedTime)}
                </p>
              </div>
              <div className="bg-slate-50 rounded-lg p-2 sm:p-3" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                <p className="font-bold text-slate-800" style={{ color: 'var(--text-primary)' }}>Hints</p>
                <p className="text-lg sm:text-xl font-bold text-yellow-600">{hintsUsed}</p>
              </div>
            </div>
          )}
          {!readonly && (
            <div className="mt-3 sm:mt-4">
            <button
                onClick={handleReplayClick}
                className="w-full px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs sm:text-sm font-medium rounded-lg transition-colors duration-200 border border-gray-300 flex items-center justify-center gap-2"
                title={isDailyMode ? "Restart today's puzzle with empty grid" : "Restart this puzzle with empty grid"}
                style={{
                  backgroundColor: 'var(--bg-tertiary)',
                  borderColor: 'var(--border-primary)',
                  color: 'var(--text-secondary)'
                }}
              >
                <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4" />
                {isDailyMode ? "Restart Daily Puzzle" : "Restart Puzzle"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid Area */}
      <div className="order-2 lg:order-1 flex-1">
        <div className="grid-container">
          {/* Control Header */}
          <div className="flex justify-between items-center mb-4">
            {/* Difficulty Selector - Only show for random puzzles */}
            <div className="relative">
              {!isDailyMode && !isSharedMode ? (
                <button
                  onClick={() => setShowDifficultySelector(!showDifficultySelector)}
                  onMouseEnter={() => setShowDifficultyInfo(true)}
                  onMouseLeave={() => setShowDifficultyInfo(false)}
                  className={`px-2 py-1 sm:px-3 sm:py-1 rounded-full text-xs sm:text-sm font-bold text-white transition-all hover:scale-105 ${
                    currentDifficulty === 'easy' ? 'bg-green-500 hover:bg-green-600' :
                    currentDifficulty === 'medium' ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-red-500 hover:bg-red-600'
                  }`}
                >
                  {currentDifficulty.charAt(0).toUpperCase() + currentDifficulty.slice(1)} Puzzle ▼
            </button>
              ) : (
                <button
                  className="px-2 py-1 sm:px-3 sm:py-1 rounded-full text-xs sm:text-sm font-bold text-white transition-all cursor-default bg-yellow-500 hover:bg-yellow-600"
                >
                  {typeof currentPuzzle.difficulty === 'string' 
                    ? currentPuzzle.difficulty.charAt(0).toUpperCase() + currentPuzzle.difficulty.slice(1) 
                    : getDifficultyLabel(currentPuzzle.difficulty || 0.5)
                  } Puzzle
                </button>
              )}

              {/* Difficulty Dropdown - Only for random puzzles */}
              {showDifficultySelector && !isDailyMode && !isSharedMode && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-10 min-w-[120px]" style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-secondary)',
                  boxShadow: 'var(--shadow-lg)'
                }}>
                  {(['easy', 'medium', 'hard'] as DifficultyLevel[]).map((diff) => (
            <button
                      key={diff}
              onClick={() => {
                        setCurrentDifficulty(diff);
                        setShowDifficultySelector(false);
                generatePuzzle();
              }}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-50 first:rounded-t-lg last:rounded-b-lg ${
                        currentDifficulty === diff ? 'bg-slate-100 font-medium' : ''
                      }`}
                      style={{
                        color: 'var(--text-primary)',
                        backgroundColor: currentDifficulty === diff ? 'var(--bg-tertiary)' : 'transparent'
                      }}
                    >
                      {diff.charAt(0).toUpperCase() + diff.slice(1)}
            </button>
                  ))}
          </div>
              )}
        </div>

            {/* Action Buttons */}
            <div className="flex space-x-2">
              <button
                onClick={() => handleHint()}
                disabled={puzzleLoading || isCompleted || !settings.hintsEnabled}
                className={`px-3 py-2 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed min-w-[60px] sm:min-w-[80px] ${
                  settings.hintsEnabled 
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
                title={!settings.hintsEnabled ? "Hints disabled in settings" : "Get a hint for any cell"}
              >
                💡 <span className="hidden sm:inline">{hintMode ? 'Select a cell' : 'Hint'}</span>
              </button>
              
              {/* New Puzzle Button - Only for random puzzles */}
              {!isDailyMode && !isSharedMode && (
                <button
                  onClick={generatePuzzle}
                  disabled={puzzleLoading}
                  className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-3 py-2 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed min-w-[60px] sm:min-w-[100px]"
                >
                  <span className="sm:hidden">New</span>
                  <span className="hidden sm:inline">New Puzzle</span>
                </button>
              )}
            </div>
          </div>

          {/* Column constraints */}
          <div className="flex mb-4 sm:mb-6">
            <div className="w-16 sm:w-20 md:w-24 lg:w-28 mr-2 sm:mr-4"></div>
          {currentPuzzle.constraints.columns.map((constraint, index) => (
              <div key={index} className="constraint-col mx-1 sm:mx-1">
                <ConstraintPopup constraint={constraint}>
                  <span className={`constraint-label ${getConstraintColor(constraint)}`}>
                    {getConstraintDisplayName(constraint)}
              </span>
                </ConstraintPopup>
            </div>
          ))}
        </div>

          {/* Hint Display */}
          {showHint && (
            <div className="mb-4 p-3 rounded-lg text-center" style={{
              backgroundColor: settings.hintsEnabled ? '#fef3c7' : '#fee2e2',
              borderColor: settings.hintsEnabled ? '#d97706' : '#dc2626',
              border: '1px solid'
            }}>
              <p className="font-medium" style={{
                color: settings.hintsEnabled ? '#92400e' : '#991b1b'
              }}>{showHint}</p>
            </div>
          )}

          {/* Grid */}
        <div className="flex flex-col">
          {grid.map((row, rowIndex) => (
              <div key={rowIndex} className="flex items-center mb-2 sm:mb-3">
                {/* Row constraint */}
              <div className="constraint-row">
                  <ConstraintPopup constraint={currentPuzzle.constraints.rows[rowIndex]}>
                    <span className={`constraint-label ${getConstraintColor(currentPuzzle.constraints.rows[rowIndex])}`}>
                      {getConstraintDisplayName(currentPuzzle.constraints.rows[rowIndex])}
                </span>
                  </ConstraintPopup>
              </div>
              
                {/* Grid cells */}
              {row.map((cell, colIndex) => (
                <button
                  key={colIndex}
                  onClick={() => handleCellClick(rowIndex, colIndex)}
                    disabled={readonly}
                    className={`grid-cell mx-1 sm:mx-1 ${
                      selectedCell && selectedCell[0] === rowIndex && selectedCell[1] === colIndex 
                        ? 'selected' 
                        : cell.pokemon 
                          ? 'filled' 
                          : ''
                    }`}
                    aria-label={cell.pokemon ? `${cell.pokemon.name}` : 'Empty cell'}
                >
                  {cell.pokemon ? (
                    <div className="flex flex-col items-center">
                        <img
                          src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${cell.pokemon.id}.png`}
                          alt={cell.pokemon.name}
                          className="pokemon-sprite"
                        />
                      <span className="pokemon-name">
                        {cell.pokemon.name}
                      </span>
                    </div>
                  ) : (
                      <div className="text-slate-400 text-3xl font-light" style={{ color: 'var(--text-tertiary)' }}>?</div>
                  )}
                </button>
              ))}
            </div>
          ))}
          </div>
        </div>
        </div>
      </div>

      {/* Difficulty Analysis - Below Grid */}
      {difficultyAnalysis && (
        <div className="mt-6 max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-slate-800" style={{ color: 'var(--text-primary)' }}>
                Difficulty Analysis
              </h4>
              <button
                onClick={() => setShowDifficultyInfo(!showDifficultyInfo)}
                className="w-5 h-5 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
                title="How difficulty is calculated"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H8c0-2.21 1.79-4 4-4s4 1.79 4 4c0 .88-.36 1.68-.93 2.25z"/>
                </svg>
              </button>
            </div>
              <div className="text-right">
                <span className="text-sm font-medium text-slate-600" style={{ color: 'var(--text-secondary)' }}>
                  {Math.round((difficultyAnalysis.averageCellDifficulty / 6) * 100)}% difficulty
                </span>
                <div className="text-xs text-slate-500" style={{ color: 'var(--text-tertiary)' }}>
                  {difficultyAnalysis.averageCellDifficulty.toFixed(1)} / 6 avg cell difficulty
                </div>
              </div>
          </div>
          
          {/* Difficulty Bar */}
          <div className="mb-3">
            <div className="flex justify-between text-xs text-slate-500 mb-1" style={{ color: 'var(--text-tertiary)' }}>
              <span>Easy</span>
              <span>Medium</span>
              <span>Hard</span>
            </div>
            <div className="h-3 bg-slate-200 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
              <div 
                className="h-full rounded-full transition-all duration-500"
                style={{ 
                  width: `${Math.min(100, (difficultyAnalysis.averageCellDifficulty / 6) * 100)}%`,
                  backgroundColor: (() => {
                    const easyCells = difficultyAnalysis.cellAnalyses.filter(cell => cell.difficulty <= 2).length;
                    const mediumCells = difficultyAnalysis.cellAnalyses.filter(cell => cell.difficulty > 2 && cell.difficulty <= 4).length;
                    const hardCells = difficultyAnalysis.cellAnalyses.filter(cell => cell.difficulty > 4).length;
                    const totalCells = easyCells + mediumCells + hardCells;
                    
                    if (totalCells === 0) return '#10b981'; // Default green
                    
                    // Calculate weighted color based on cell distribution
                    const easyWeight = easyCells / totalCells;
                    const mediumWeight = mediumCells / totalCells;
                    const hardWeight = hardCells / totalCells;
                    
                    // RGB values for better color mixing (blue -> purple -> red)
                    const easyColor = [59, 130, 246];    // blue-500 (cool, calm)
                    const mediumColor = [147, 51, 234];  // purple-600 (transition)  
                    const hardColor = [239, 68, 68];     // red-500 (danger)
                    
                    // Blend colors based on weights
                    const r = Math.round(easyColor[0] * easyWeight + mediumColor[0] * mediumWeight + hardColor[0] * hardWeight);
                    const g = Math.round(easyColor[1] * easyWeight + mediumColor[1] * mediumWeight + hardColor[1] * hardWeight);
                    const b = Math.round(easyColor[2] * easyWeight + mediumColor[2] * mediumWeight + hardColor[2] * hardWeight);
                    
                    return `rgb(${r}, ${g}, ${b})`;
                  })()
                }}
              />
            </div>
          </div>

          {/* Cell Breakdown */}
          <div className="grid grid-cols-3 gap-4 text-center text-sm">
            <div>
              <div className="font-bold text-lg text-blue-500">
                {difficultyAnalysis.cellAnalyses.filter(cell => cell.difficulty <= 2).length}
          </div>
              <div className="text-slate-500" style={{ color: 'var(--text-tertiary)' }}>Easy Cells</div>
            </div>
            <div>
              <div className="font-bold text-lg text-purple-600">
                {difficultyAnalysis.cellAnalyses.filter(cell => cell.difficulty > 2 && cell.difficulty <= 4).length}
              </div>
              <div className="text-slate-500" style={{ color: 'var(--text-tertiary)' }}>Medium Cells</div>
            </div>
            <div>
              <div className="font-bold text-lg text-red-600">
                {difficultyAnalysis.cellAnalyses.filter(cell => cell.difficulty > 4).length}
              </div>
              <div className="text-slate-500" style={{ color: 'var(--text-tertiary)' }}>Hard Cells</div>
            </div>
          </div>

          {/* Expandable Explanation */}
          {showDifficultyInfo && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200" style={{ 
              backgroundColor: 'var(--bg-tertiary)',
              borderColor: 'var(--border-secondary)'
            }}>
              <h5 className="text-sm font-medium text-slate-700 mb-2" style={{ color: 'var(--text-primary)' }}>
                How Difficulty is Calculated
              </h5>
                              <ul className="text-sm text-slate-600 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <li>• Each cell is analyzed for how many Pokémon satisfy both constraints</li>
                  <li>• <strong>Easy:</strong> 15+ Pokémon available (difficulty score 1-2)</li>
                  <li>• <strong>Medium:</strong> 5-14 Pokémon available (difficulty score 3-4)</li>
                  <li>• <strong>Hard:</strong> 1-4 Pokémon available (difficulty score 5+)</li>
                  <li>• The percentage shows average difficulty across all cells (out of max difficulty 6)</li>
                </ul>
            </div>
          )}
        </div>
      )}

      {/* Completion Modal */}
      {completionScoreBreakdown && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-gradient-to-r from-green-400 via-emerald-500 to-teal-600 text-white p-6 rounded-t-2xl text-center relative">
              <button
                onClick={handleCloseCompletionModal}
                className="absolute top-4 right-4 w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-colors"
              >
                <span className="text-white text-lg leading-none">×</span>
              </button>
              <div className="text-4xl mb-2">🎉</div>
              <h3 className="text-2xl font-bold mb-2">Puzzle Completed!</h3>
              <div className={`inline-flex px-4 py-2 rounded-xl font-bold text-lg ${getGradeColor(completionScoreBreakdown.grade)}`}>
                Grade: {completionScoreBreakdown.grade}
              </div>
              <div className="text-sm text-green-100 mt-2 opacity-90">
                Performance: {Math.round(calculatePerformancePercentage({
                  gridSize: effectiveGridSize,
                  difficultyAnalysis,
                  difficultyScore: typeof currentPuzzle?.difficulty === 'number' ? currentPuzzle.difficulty : 0.5,
                  totalGuesses: guessCount,
                  wrongGuesses,
                  hintsUsed,
                  completionTime: Math.floor((completionTime || elapsedTime) / 1000),
                  isHardMode: settings.hardGuessingMode
                }))}% • Fair grading across all grid sizes
              </div>
            </div>

            {/* Score Details */}
            <div className="p-6 space-y-4" style={{ color: 'var(--text-primary)' }}>
              {/* Final Score */}
              <div className="text-center mb-6">
                <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                  {completionScoreBreakdown.finalScore.toLocaleString()}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  points earned
                </div>
              </div>

              {/* Performance Stats */}
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="font-medium">Guesses:</span>
                  <span>{guessCount}</span>
                </div>
                {settings.hardGuessingMode && wrongGuesses > 0 && (
                  <div className="flex justify-between">
                    <span className="font-medium">Wrong Guesses:</span>
                    <span className="text-red-500">{wrongGuesses}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="font-medium">Time:</span>
                  <span>{completionTime !== null ? formatTime(completionTime) : formatTime(elapsedTime)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Hints Used:</span>
                  <span>{hintsUsed}</span>
                </div>
                {settings.hardGuessingMode && (
                  <div className="flex justify-between">
                    <span className="font-medium">Hard Mode Bonus:</span>
                    <span className="text-orange-500">+{completionScoreBreakdown.hardModeBonus.toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* Performance Grade Explanation */}
              <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-600">
                <button
                  onClick={() => setShowGradeExplanation(!showGradeExplanation)}
                  className="flex items-center justify-between w-full text-left font-bold mb-3 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Grade Explanation</span>
                  <span className="text-lg transform transition-transform" style={{ 
                    transform: showGradeExplanation ? 'rotate(180deg)' : 'rotate(0deg)' 
                  }}>
                    ▼
                  </span>
          </button>
                                  {showGradeExplanation && (
                    <div className="text-sm space-y-3" style={{ color: 'var(--text-secondary)' }}>
                      {/* Current Performance Breakdown */}
                      <div className="bg-slate-100 dark:bg-slate-700 p-3 rounded-lg">
                        <p className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Your Performance:</p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>• <strong>Guess efficiency:</strong> {Math.round((Math.min(gridDimension * gridDimension, guessCount) / guessCount) * 100)}%</div>
                          <div>• <strong>Time efficiency:</strong> {completionTime ? Math.round((idealTimes[effectiveGridSize] / (completionTime / 1000)) * 100) : 0}%</div>
                          <div>• <strong>Hints used:</strong> {hintsUsed} (-{hintsUsed * 10}%)</div>
                          <div>• <strong>Wrong guesses:</strong> {wrongGuesses} (-{wrongGuesses * 5}%)</div>
        </div>
                      </div>

                      {/* Grade Requirements */}
                      <div>
                        <p className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Grade Requirements:</p>
                        <div className="text-xs space-y-1">
                          <div className="flex justify-between">
                            <span><strong>S+:</strong> Perfect game + 90%+ performance</span>
                            {(() => {
                              const isPerfectGame = completionScoreBreakdown.perfectGameBonus > 0;
                              const performance = completionTime ? Math.round(calculatePerformancePercentage({
                                gridSize: effectiveGridSize,
                                totalGuesses: guessCount,
                                wrongGuesses,
                                hintsUsed,
                                completionTime: Math.floor(completionTime / 1000),
                                isHardMode: settings.hardGuessingMode
                              })) : 0;
                              const hasRequiredPerformance = performance >= 90;
                              
                              if (isPerfectGame && hasRequiredPerformance) {
                                return <span className="text-green-600">✅</span>;
                              } else if (isPerfectGame && !hasRequiredPerformance) {
                                return <span className="text-yellow-500" title={`Perfect game achieved! Need ${90 - performance}% more performance for S+`}>⚡</span>;
                              } else {
                                return <span className="text-orange-500">❌</span>;
                              }
                            })()}
                          </div>
                          <div className="flex justify-between">
                            <span><strong>S:</strong> 85%+ performance</span>
                            {completionTime && Math.round(calculatePerformancePercentage({
                              gridSize: effectiveGridSize,
                              totalGuesses: guessCount,
                              wrongGuesses,
                              hintsUsed,
                              completionTime: Math.floor(completionTime / 1000),
                              isHardMode: settings.hardGuessingMode
                            })) >= 85 ? 
                            <span className="text-green-600">✅</span> : 
                            <span className="text-gray-400">○</span>}
                          </div>
                          <div className="flex justify-between">
                            <span><strong>A+:</strong> 75%+ performance</span>
                            {completionTime && Math.round(calculatePerformancePercentage({
                              gridSize: effectiveGridSize,
                              totalGuesses: guessCount,
                              wrongGuesses,
                              hintsUsed,
                              completionTime: Math.floor(completionTime / 1000),
                              isHardMode: settings.hardGuessingMode
                            })) >= 75 ? 
                            <span className="text-green-600">✅</span> : 
                            <span className="text-gray-400">○</span>}
                          </div>
                        </div>
                      </div>

                      {/* Improvement Tips */}
                      <div>
                        <p className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                          {completionScoreBreakdown.grade === 'S+' ? '🎉 Perfect!' : '💡 To Improve:'}
                        </p>
                        {completionScoreBreakdown.grade !== 'S+' && (
                          <div className="text-xs space-y-1">
                            {hintsUsed > 0 && (
                              <div>• <strong>Avoid hints:</strong> Each hint costs 10% performance</div>
                            )}
                            {wrongGuesses > 0 && (
                              <div>• <strong>Reduce wrong guesses:</strong> Each costs 5% performance</div>
                            )}
                            {guessCount > gridDimension * gridDimension && (
                              <div>• <strong>Optimize guesses:</strong> Aim for {gridDimension * gridDimension} total guesses</div>
                            )}
                            {completionTime && Math.floor(completionTime / 1000) > idealTimes[effectiveGridSize] && (
                              <div>• <strong>Speed up:</strong> Try to finish under {idealTimes[effectiveGridSize]}s for speed bonus</div>
                            )}
                            {completionScoreBreakdown.perfectGameBonus === 0 && (
                              <div>• <strong>Perfect game needed for S+:</strong> {gridDimension * gridDimension} guesses, 0 hints, 0 wrong guesses</div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Fair Grading Note */}
                      <p className="text-xs text-center opacity-75 pt-2 border-t border-slate-300 dark:border-slate-600">
                        <strong>Fair grading:</strong> Same scale for all grid sizes • Based on efficiency, not raw score
                      </p>
            </div>
                  )}
            </div>

              {/* Score Breakdown */}
              <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-600">
                <h4 className="font-bold mb-3">Score Breakdown:</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Base Score:</span>
                    <span className="text-green-600">+{completionScoreBreakdown.baseScore.toLocaleString()}</span>
            </div>
                  {completionScoreBreakdown.difficultyBonus > 0 && (
                    <div className="flex justify-between">
                      <span>Difficulty Bonus:</span>
                      <span className="text-green-600">+{completionScoreBreakdown.difficultyBonus.toLocaleString()}</span>
          </div>
                  )}
                  {completionScoreBreakdown.timeBonus > 0 && (
                    <div className="flex justify-between">
                      <span>Time Bonus:</span>
                      <span className="text-green-600">+{completionScoreBreakdown.timeBonus.toLocaleString()}</span>
        </div>
                  )}
                  {completionScoreBreakdown.efficiencyBonus > 0 && (
                    <div className="flex justify-between">
                      <span>Efficiency Bonus:</span>
                      <span className="text-green-600">+{completionScoreBreakdown.efficiencyBonus.toLocaleString()}</span>
                    </div>
                  )}
                  {completionScoreBreakdown.perfectGameBonus > 0 && (
                    <div className="flex justify-between">
                      <span>Perfect Game Bonus:</span>
                      <span className="text-yellow-600">+{completionScoreBreakdown.perfectGameBonus.toLocaleString()}</span>
                    </div>
                  )}
                  {completionScoreBreakdown.wrongGuessPenalty > 0 && (
                    <div className="flex justify-between">
                      <span>Wrong Guess Penalty:</span>
                      <span className="text-red-600">-{completionScoreBreakdown.wrongGuessPenalty.toLocaleString()}</span>
                    </div>
                  )}
                  {completionScoreBreakdown.hintPenalty > 0 && (
                    <div className="flex justify-between">
                      <span>Hint Penalty:</span>
                      <span className="text-red-600">-{completionScoreBreakdown.hintPenalty.toLocaleString()}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-600 flex gap-3">
                <button
                  onClick={handleReplayClick}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-xl font-bold transition-colors"
                >
                  Play Again
                </button>
                {!isDailyMode && !isSharedMode && (
                  <button
                    onClick={() => setShowShareModal(true)}
                    className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors flex items-center gap-2"
                  >
                    <Share2 className="w-4 h-4" />
                    Share
                  </button>
                )}
                <button
                  onClick={handleCloseCompletionModal}
                  className="px-4 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 rounded-xl font-medium transition-colors"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pokemon Selector Modal */}
      {showPokemonSelector && selectedCell && (
        <PokemonSelector
          isOpen={true}
          onClose={() => {setShowPokemonSelector(false); setHintMode(false);}}
          onSelect={handlePokemonSelect}
          constraints={getConstraintsForCell(selectedCell[0], selectedCell[1])}
          onHintUsed={() => setHintsUsed(prev => prev + 1)} // Increment hints when lightbulb used
        />
      )}

      {/* Share Puzzle Modal */}
      {showShareModal && currentPuzzle && (
        <SharePuzzleModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          puzzleData={{
            grid_size: currentPuzzle.gridSize,
            constraints: {
              rows: currentPuzzle.constraints.rows,
              columns: currentPuzzle.constraints.columns
            },
            difficulty_score: currentPuzzle.difficulty === 'easy' ? 0.3 : currentPuzzle.difficulty === 'medium' ? 0.6 : 0.9
          }}
        />
      )}
    </div>
  );
}