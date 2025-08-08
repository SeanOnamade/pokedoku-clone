'use client';

import { useState, useEffect } from 'react';
import { Pokemon } from '@/types';
import PokemonSelector from './PokemonSelector';
import ConstraintPopup from './ConstraintPopup';
import { puzzleGenerator, GeneratedPuzzle } from '@/lib/puzzleGenerator';
import { ConstraintEngine } from '@/lib/constraints';
import { pokeApiService } from '@/lib/pokeapi';

interface PuzzleGridProps {
  size: '2x2' | '3x3' | '4x4';
}

interface GridCell {
  pokemon: Pokemon | null;
  isSelected: boolean;
}

const mockConstraints = {
  '2x2': {
    rows: ['Fire', 'Water'],
    columns: ['Gen 1', 'Gen 2'], // Fixed for better 2x2 testing
  },
  '3x3': {
    rows: ['Fire', 'Water', 'Grass'],
    columns: ['Gen 1', 'Gen 2', 'Gen 3'], // Fixed for better 3x3 testing
  },
  '4x4': {
    rows: ['Fire', 'Water', 'Grass', 'Electric'],
    columns: ['Gen 1', 'Gen 2', 'Gen 3', 'Gen 4'], // Fixed for better 4x4 testing
  },
};

const typeColors: Record<string, string> = {
  Fire: 'bg-red-500',
  Water: 'bg-blue-500', 
  Grass: 'bg-green-500',
  Steel: 'bg-gray-500',
  Ghost: 'bg-purple-600',
  Poison: 'bg-purple-500',
  Electric: 'bg-yellow-500',
  Ice: 'bg-cyan-400',
  Dragon: 'bg-indigo-600',
  Dark: 'bg-gray-800',
  Fighting: 'bg-red-600',
  Ground: 'bg-yellow-600',
  Flying: 'bg-blue-400',
  Bug: 'bg-green-400',
  Rock: 'bg-yellow-700',
  Psychic: 'bg-pink-500',
  Fairy: 'bg-pink-300',
  Normal: 'bg-gray-400',
  // Regions
  Kanto: 'bg-blue-500',
  Johto: 'bg-purple-500',
  Hoenn: 'bg-green-500',
  Sinnoh: 'bg-red-500',
  Unova: 'bg-gray-600',
  Kalos: 'bg-blue-600',
  Alola: 'bg-orange-500',
  Galar: 'bg-purple-700',
  Paldea: 'bg-indigo-500',
  // Other constraints
  Basic: 'bg-green-300',
  Second: 'bg-yellow-400',
  Final: 'bg-red-400',
  Legendary: 'bg-yellow-600',
  Mythical: 'bg-purple-700',
  'Single Type': 'bg-gray-300',
  'Two Types': 'bg-gray-600',
};

export default function PuzzleGrid({ size }: PuzzleGridProps) {
  const gridDimension = parseInt(size.charAt(0));
  const [grid, setGrid] = useState<GridCell[][]>([]);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [showPokemonSelector, setShowPokemonSelector] = useState(false);
  const [guessCount, setGuessCount] = useState(0);
  const [startTime, setStartTime] = useState(Date.now());
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [isCompleted, setIsCompleted] = useState(false);
  const [completionTime, setCompletionTime] = useState<number | null>(null);
  const [currentPuzzle, setCurrentPuzzle] = useState<GeneratedPuzzle | null>(null);
  const [puzzleLoading, setPuzzleLoading] = useState(true);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHint, setShowHint] = useState<string | null>(null);
  const [hintMode, setHintMode] = useState(false); // Track if hint mode is active
  const [generationAttempts, setGenerationAttempts] = useState(0); // Track puzzle generation attempts

  // Generate puzzle when grid size changes
  useEffect(() => {
    const generatePuzzle = async () => {
      setPuzzleLoading(true);
      setGenerationAttempts(0); // Reset attempts at start of generation
      try {
        // Add timeout to prevent hanging (increased for more complex puzzles)
        const timeoutPromise = new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Puzzle generation timeout')), 30000) // Increased for 1010 Pokemon
        );
        
        const puzzlePromise = puzzleGenerator.generateRandomPuzzle(size, (attempt) => {
          // console.log('Puzzle generation attempt:', attempt);
          setGenerationAttempts(attempt);
        });
        const puzzle = await Promise.race([puzzlePromise, timeoutPromise]);
        
        setCurrentPuzzle(puzzle);
        console.log('Generated puzzle:', puzzle);
      } catch (error) {
        console.error('Failed to generate puzzle:', error);
        // Use fallback
        setCurrentPuzzle({
          gridSize: size,
          constraints: mockConstraints[size],
          difficulty: 'medium'
        });
      } finally {
        setPuzzleLoading(false);
      }
    };

    generatePuzzle();
  }, [size]);

  // Initialize grid when puzzle changes
  useEffect(() => {
    if (!currentPuzzle) return;
    
    const newGrid: GridCell[][] = [];
    for (let i = 0; i < gridDimension; i++) {
      newGrid[i] = [];
      for (let j = 0; j < gridDimension; j++) {
        newGrid[i][j] = { pokemon: null, isSelected: false };
      }
    }
    setGrid(newGrid);
    setSelectedCell(null);
    // Reset game state when puzzle changes
    setGuessCount(0);
    const now = Date.now();
    setStartTime(now);
    setCurrentTime(now);
    setIsCompleted(false);
    setCompletionTime(null);
    setHintsUsed(0);
    setShowHint(null);
    setHintMode(false);
    // Don't reset generation attempts here - keep them visible until new generation starts
  }, [currentPuzzle, gridDimension]);

  // Timer effect
  useEffect(() => {
    if (isCompleted) return;

    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [isCompleted]);

  // Reset hint mode when selector closes
  useEffect(() => {
    if (!showPokemonSelector) {
      setHintMode(false);
    }
  }, [showPokemonSelector]);

  const handleCellClick = (row: number, col: number) => {
    if (isCompleted) return; // Prevent interaction after completion
    
    // If hint mode is active, get hint for this cell immediately
    if (hintMode) {
      handleHint(row, col); // This will handle clearing hint mode
      return; // Don't update selection state in hint mode
    }
    
    // Normal mode: update selection and open Pokemon selector
    setSelectedCell([row, col]);
    // Update grid selection state
    setGrid(prevGrid => 
      prevGrid.map((gridRow, i) =>
        gridRow.map((cell, j) => ({
          ...cell,
          isSelected: i === row && j === col
        }))
      )
    );
    
    setShowPokemonSelector(true);
  };

  const handlePokemonSelect = (pokemon: Pokemon) => {
    if (selectedCell) {
      const [row, col] = selectedCell;
      
      // Check if Pokemon is already used in any cell
      const isPokemonAlreadyUsed = grid.some(gridRow =>
        gridRow.some(cell => cell.pokemon && cell.pokemon.id === pokemon.id)
      );
      
      if (isPokemonAlreadyUsed) {
        // Better UX: Show a temporary message instead of alert
        setShowHint(`❌ ${pokemon.name} is already used! Choose a different Pokémon.`);
        setTimeout(() => setShowHint(null), 3000);
        return; // Prevent selection
      }
      
      setGrid(prevGrid => 
        prevGrid.map((gridRow, i) =>
          gridRow.map((cell, j) => ({
            ...cell,
            pokemon: i === row && j === col ? pokemon : cell.pokemon,
            isSelected: false
          }))
        )
      );
      setGuessCount(prev => prev + 1);
      setSelectedCell(null);
    }
  };

  const getConstraintsForCell = (row: number, col: number): string[] => {
    if (!currentPuzzle) return [];
    return [currentPuzzle.constraints.rows[row], currentPuzzle.constraints.columns[col]];
  };

  const getHintForCell = async (row: number, col: number): Promise<string> => {
    if (!currentPuzzle) return "No puzzle loaded";
    
    // Input validation
    if (row < 0 || row >= gridDimension || col < 0 || col >= gridDimension) {
      return "Invalid cell position";
    }
    
    try {
      const constraints = getConstraintsForCell(row, col);
      const constraintObjects = constraints.map(c => ConstraintEngine.stringToConstraint(c));
      
      // Check ALL Pokemon for accurate count, but sample for display
      const allPokemon = puzzleGenerator.getAllPokemon(); // Use the same data that's already loaded
      
      // First, get accurate count by checking ALL Pokemon
      const allValidPokemon = allPokemon.filter(p => 
        ConstraintEngine.validateMultipleConstraints(p, constraintObjects)
      );
      
      if (allValidPokemon.length > 0) {
        const randomValid = allValidPokemon[Math.floor(Math.random() * allValidPokemon.length)];
        return `💡 Try: ${randomValid.name.charAt(0).toUpperCase() + randomValid.name.slice(1)} (${randomValid.types.join('/')}) • ${allValidPokemon.length} valid options`;
      }
      
      return `No valid Pokémon found for ${constraints.join(' + ')}`;
    } catch (error) {
      console.error('Error getting hint:', error);
      return "Error getting hint";
    }
  };

  const handleHint = async (cellRow?: number, cellCol?: number) => {
    // If no coordinates provided, activate hint mode
    if (cellRow === undefined || cellCol === undefined) {
      // Clear any existing hint and enter hint mode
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
    
    // We have coordinates, so provide the hint
    setShowHint("🔍 Getting hint...");
    try {
      const hint = await getHintForCell(cellRow, cellCol);
      setShowHint(hint);
      setHintsUsed(prev => prev + 1);
      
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

  // Check if puzzle is completed
  const checkCompletion = (currentGrid: GridCell[][]): boolean => {
    // Check if all cells are filled
    const allFilled = currentGrid.every(row => 
      row.every(cell => cell.pokemon !== null)
    );

    if (!allFilled) return false;

    // Check for duplicate Pokemon
    const usedPokemonIds = new Set<number>();
    for (const row of currentGrid) {
      for (const cell of row) {
        if (cell.pokemon) {
          if (usedPokemonIds.has(cell.pokemon.id)) {
            return false; // Duplicate found
          }
          usedPokemonIds.add(cell.pokemon.id);
        }
      }
    }

    return true;
  };

  // Check completion whenever grid changes
  useEffect(() => {
    if (!isCompleted && checkCompletion(grid)) {
      setIsCompleted(true);
      setCompletionTime(Date.now() - startTime);
    }
  }, [grid, isCompleted, startTime]);

  // Show loading state with attempt feedback while puzzle is being generated
  if (puzzleLoading || !currentPuzzle) {
    return (
      <div className="flex flex-col items-center">
        <div className="grid-container">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-slate-600 mb-2">Generating new puzzle...</p>
              <p className="text-sm text-slate-500">Creating valid constraints...</p>
              {generationAttempts > 0 && (
                <div className="mt-3 mb-3">
                  <p className="text-sm font-medium text-blue-600">
                    Attempt {generationAttempts}/8
                  </p>
                  <div className="w-48 bg-gray-200 rounded-full h-2 mt-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(generationAttempts / 8) * 100}%` }}
                    />
                  </div>
                </div>
              )}
              {/* Debug info */}
              <div className="mt-2 text-xs text-slate-400">
                Debug: Attempts = {generationAttempts}, Loading = {puzzleLoading ? 'true' : 'false'}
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

  return (
    <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 sm:gap-8 max-w-7xl mx-auto w-full">
      {/* How to Play Section - Mobile: Top, Desktop: Right Side */}
      {!isCompleted && (
        <div className="order-1 lg:order-2 w-full lg:w-80 lg:flex-shrink-0 lg:self-center">
          <div className="p-4 sm:p-6 bg-white rounded-xl sm:rounded-2xl shadow-lg border border-slate-200 text-center">
            <h3 className="text-base sm:text-lg font-bold text-slate-800 mb-2 sm:mb-3">How to Play</h3>
            <p className="text-xs sm:text-sm text-slate-600 mb-2 sm:mb-3">
              Click any cell to select a Pokémon that matches both the row and column constraints.
            </p>
            <p className="text-xs text-slate-500 mb-3 sm:mb-4">
              Each cell needs a Pokémon that satisfies both requirements!
            </p>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 text-xs sm:text-sm">
              <div className="bg-slate-50 rounded-lg p-2 sm:p-3">
                <p className="font-bold text-slate-800">Guesses</p>
                <p className="text-lg sm:text-xl font-bold text-blue-600">{guessCount}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-2 sm:p-3">
                <p className="font-bold text-slate-800">Time</p>
                <p className="text-lg sm:text-xl font-bold text-purple-600 whitespace-nowrap tabular-nums">
                  {(() => {
                    const totalSeconds = Math.max(0, Math.floor((currentTime - startTime) / 1000));
                    const minutes = Math.floor(totalSeconds / 60);
                    const seconds = totalSeconds % 60;
                    const formattedSeconds = seconds.toString().padStart(2, '0');
                    return minutes > 0 ? `${minutes}m ${formattedSeconds}s` : `${totalSeconds}s`;
                  })()}
                </p>
              </div>
              <div className="bg-slate-50 rounded-lg p-2 sm:p-3">
                <p className="font-bold text-slate-800">Hints</p>
                <p className="text-lg sm:text-xl font-bold text-yellow-600">{hintsUsed}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid Section - Mobile: Bottom, Desktop: Left Side */}
      <div className="order-2 lg:order-1 flex-1">
        <div className="grid-container">
          {/* Puzzle Info */}
          <div className="flex justify-between items-center mb-4">
            <span className={`px-2 py-1 sm:px-3 sm:py-1 rounded-full text-xs sm:text-sm font-bold text-white ${
              currentPuzzle.difficulty === 'easy' ? 'bg-green-500' :
              currentPuzzle.difficulty === 'medium' ? 'bg-yellow-500' : 'bg-red-500'
            }`}>
              {currentPuzzle.difficulty.charAt(0).toUpperCase() + currentPuzzle.difficulty.slice(1)} Puzzle
            </span>
            
            <div className="flex space-x-2">
              <button
                onClick={() => handleHint()}
                disabled={puzzleLoading || isCompleted}
                className={`px-3 py-2 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed min-w-[60px] sm:min-w-[80px] ${
                  hintMode 
                    ? 'bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white animate-pulse'
                    : 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white'
                }`}
              >
                💡 <span className="hidden sm:inline">{hintMode ? 'Select a cell' : 'Hint'}</span>
              </button>
              
              <button
                onClick={() => {
                  const generatePuzzle = async () => {
                    setPuzzleLoading(true);
                    setCurrentPuzzle(null); // Clear current puzzle first
                    try {
                      // Add timeout protection (increased for complex puzzles)
                      const timeoutPromise = new Promise<never>((_, reject) => 
                        setTimeout(() => reject(new Error('New puzzle generation timeout')), 30000) // Increased for 1010 Pokemon
                      );
                      
                      const puzzlePromise = puzzleGenerator.generateRandomPuzzle(size, (attempt) => {
                        // console.log('New puzzle generation attempt:', attempt);
                        setGenerationAttempts(attempt);
                      });
                      const puzzle = await Promise.race([puzzlePromise, timeoutPromise]);
                      
                      setCurrentPuzzle(puzzle);
                      console.log('Generated new puzzle:', puzzle);
                    } catch (error) {
                      console.error('Failed to generate new puzzle:', error);
                      // Use fallback on timeout or error
                      setCurrentPuzzle({
                        gridSize: size,
                        constraints: mockConstraints[size],
                        difficulty: 'medium'
                      });
                    } finally {
                      setPuzzleLoading(false);
                    }
                  };
                  generatePuzzle();
                }}
                disabled={puzzleLoading}
                className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-3 py-2 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed min-w-[60px] sm:min-w-[100px]"
              >
                <span className="sm:hidden">New</span>
                <span className="hidden sm:inline">New Puzzle</span>
              </button>
            </div>
          </div>

          {/* Hint Display */}
          {showHint && (
            <div className="mb-4 p-3 bg-yellow-100 border border-yellow-300 rounded-lg text-center">
              <p className="text-yellow-800 font-medium">{showHint}</p>
            </div>
          )}

          {/* Column Constraints */}
          <div className="flex mb-4 sm:mb-6">
            <div className="w-16 sm:w-20 md:w-24 lg:w-28 mr-2 sm:mr-4"></div> {/* Empty corner */}
            {currentPuzzle.constraints.columns.map((constraint, index) => (
              <div key={index} className="constraint-col mx-1 sm:mx-1">
                <ConstraintPopup constraint={constraint}>
                  <span className={`constraint-label ${typeColors[constraint] || 'bg-slate-500'}`}>
                    {constraint}
                  </span>
                </ConstraintPopup>
              </div>
            ))}
          </div>

          {/* Grid with Row Constraints */}
          <div className="flex flex-col">
            {grid.map((row, rowIndex) => (
              <div key={rowIndex} className="flex items-center mb-2 sm:mb-3">
                {/* Row Constraint */}
                <div className="constraint-row">
                  <ConstraintPopup constraint={currentPuzzle.constraints.rows[rowIndex]}>
                    <span className={`constraint-label ${typeColors[currentPuzzle.constraints.rows[rowIndex]] || 'bg-slate-500'}`}>
                      {currentPuzzle.constraints.rows[rowIndex]}
                    </span>
                  </ConstraintPopup>
                </div>
                
                {/* Grid Cells */}
                {row.map((cell, colIndex) => (
                  <button
                    key={colIndex}
                    className={`grid-cell mx-1 sm:mx-1 ${cell.isSelected ? 'selected' : ''} ${cell.pokemon ? 'filled' : ''}`}
                    onClick={() => handleCellClick(rowIndex, colIndex)}
                    aria-label={cell.pokemon ? `Cell filled with ${cell.pokemon.name}` : 'Empty cell'}
                  >
                    {cell.pokemon ? (
                      <div className="flex flex-col items-center">
                        {cell.pokemon.sprite_url && (
                          <img
                            src={cell.pokemon.sprite_url}
                            alt={cell.pokemon.name}
                            className="pokemon-sprite"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                        <span className="pokemon-name">
                          {cell.pokemon.name}
                        </span>
                      </div>
                    ) : (
                      <div className="text-slate-400 text-3xl font-light">?</div>
                    )}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pokemon Selector Modal */}
      {showPokemonSelector && selectedCell && !hintMode && (
        <PokemonSelector
          isOpen={showPokemonSelector && !hintMode}
          onClose={() => {
            setShowPokemonSelector(false);
            setSelectedCell(null);
            // Clear selection
            setGrid(prevGrid => 
              prevGrid.map(row =>
                row.map(cell => ({ ...cell, isSelected: false }))
              )
            );
          }}
          onSelect={handlePokemonSelect}
          constraints={getConstraintsForCell(selectedCell[0], selectedCell[1])}
          onHintUsed={() => setHintsUsed(prev => prev + 1)} // Increment hints when lightbulb used
        />
      )}

      {/* Completion Results */}
      {isCompleted && completionTime && (
        <div className="mt-8 p-8 bg-gradient-to-r from-green-400 via-emerald-500 to-teal-600 rounded-2xl shadow-2xl border border-green-300 max-w-md text-center text-white">
          <div className="text-4xl mb-4">🎉</div>
          <h3 className="text-2xl font-bold mb-4">Puzzle Completed!</h3>
          <div className="space-y-2 text-lg">
            <p className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
              <strong>Guesses:</strong> {guessCount}
            </p>
            <p className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
              <strong>Time:</strong> {Math.floor(completionTime / 1000)}s
            </p>
            <p className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
              <strong>Hints Used:</strong> {hintsUsed}
            </p>
            <p className="text-sm text-green-100 mt-4">
              Perfect score: Complete with {gridDimension * gridDimension} guesses and no hints!
            </p>
          </div>
          <button
            onClick={async () => {
              setPuzzleLoading(true);
              setCurrentPuzzle(null); // Clear current puzzle first
              try {
                // Add timeout protection (increased for complex puzzles)
                const timeoutPromise = new Promise<never>((_, reject) => 
                  setTimeout(() => reject(new Error('Play again puzzle generation timeout')), 30000) // Increased for 1010 Pokemon
                );
                
                const puzzlePromise = puzzleGenerator.generateRandomPuzzle(size, (attempt) => {
                  // console.log('Play again puzzle generation attempt:', attempt);
                  setGenerationAttempts(attempt);
                });
                const puzzle = await Promise.race([puzzlePromise, timeoutPromise]);
                
                setCurrentPuzzle(puzzle);
                console.log('Generated new puzzle for play again:', puzzle);
              } catch (error) {
                console.error('Failed to generate new puzzle:', error);
                // Use fallback instead of reload
                setCurrentPuzzle({
                  gridSize: size,
                  constraints: mockConstraints[size],
                  difficulty: 'medium'
                });
              } finally {
                setPuzzleLoading(false);
              }
            }}
            className="mt-6 bg-white text-green-600 px-6 py-3 rounded-xl font-bold hover:bg-green-50 transition-all transform hover:scale-105 shadow-lg"
          >
            Play Again
          </button>
        </div>
      )}

    </div>
  );
}