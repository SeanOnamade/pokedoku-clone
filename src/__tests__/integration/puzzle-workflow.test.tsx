import React from 'react'
import { render, screen, fireEvent, waitFor } from '../../test-utils/test-utils'
import PuzzleGrid from '@/components/PuzzleGrid'
import { mockPikachu, mockCharizard, mockGeneratedPuzzle } from '../../test-utils/mock-data'

// Mock all dependencies
jest.mock('@/lib/puzzleGenerator', () => ({
  puzzleGenerator: {
    generateRandomPuzzle: jest.fn(),
    getAllPokemon: jest.fn(() => [mockPikachu, mockCharizard]),
    initialize: jest.fn(() => Promise.resolve()),
  },
}))

jest.mock('@/lib/constraints', () => ({
  ConstraintEngine: {
    stringToConstraint: jest.fn((constraint) => ({
      type: 'pokemon_type',
      value: constraint.toLowerCase()
    })),
    validateMultipleConstraints: jest.fn(() => true),
    validateConstraint: jest.fn(() => true),
  },
}))

// Mock the entire PokemonSelector with realistic behavior
jest.mock('@/components/PokemonSelector', () => {
  return function MockPokemonSelector({ isOpen, onClose, onSelect, constraints }: any) {
    if (!isOpen) return null
    
    return (
      <div data-testid="pokemon-selector">
        <div>Constraints: {constraints.join(', ')}</div>
        <div data-testid="pokemon-options">
          <button onClick={() => onSelect(mockPikachu)}>
            {mockPikachu.name}
          </button>
          <button onClick={() => onSelect(mockCharizard)}>
            {mockCharizard.name}
          </button>
        </div>
        <button onClick={onClose} data-testid="close-selector">
          Close
        </button>
      </div>
    )
  }
})

describe('Puzzle Workflow Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // Reset mock implementation to return resolved promise by default
    const { puzzleGenerator } = require('@/lib/puzzleGenerator')
    // Make mock responsive to grid size parameter
    puzzleGenerator.generateRandomPuzzle.mockImplementation((gridSize: '2x2' | '3x3' | '4x4') => {
      const basePuzzle = { ...mockGeneratedPuzzle, gridSize }
      // Adjust constraints based on grid size
      if (gridSize === '2x2') {
        basePuzzle.constraints = {
          rows: ['Fire', 'Water'],
          columns: ['Kanto', 'Johto']
        }
      } else if (gridSize === '4x4') {
        basePuzzle.constraints = {
          rows: ['Fire', 'Water', 'Grass', 'Electric'],
          columns: ['Kanto', 'Johto', 'Hoenn', 'Sinnoh']
        }
      }
      return Promise.resolve(basePuzzle)
    })
  })

  it('should complete a full puzzle workflow', async () => {
    render(<PuzzleGrid size="2x2" />)

    // Wait for puzzle to load
    await waitFor(() => {
      expect(screen.getByText('Fire')).toBeInTheDocument()
    })

    // Get all empty cells
    const cells = screen.getAllByRole('button').filter(btn => 
      btn.textContent?.includes('?')
    )
    expect(cells).toHaveLength(4) // 2x2 grid

    // Click first cell
    fireEvent.click(cells[0])

    // Pokemon selector should open
    await waitFor(() => {
      expect(screen.getByTestId('pokemon-selector')).toBeInTheDocument()
    })

    // Should show constraints for the cell
    expect(screen.getByText(/Constraints:/)).toBeInTheDocument()

    // Select Pikachu
    fireEvent.click(screen.getByText(mockPikachu.name))

    // Selector should close
    await waitFor(() => {
      expect(screen.queryByTestId('pokemon-selector')).not.toBeInTheDocument()
    })

    // Cell should now show Pikachu
    expect(screen.getByText(mockPikachu.name)).toBeInTheDocument()

    // Game stats should update
    expect(screen.getByText('1')).toBeInTheDocument() // Guess count
  })

  it('should handle cell selection and deselection', async () => {
    render(<PuzzleGrid size="2x2" />)

    await waitFor(() => {
      expect(screen.getByText('Fire')).toBeInTheDocument()
    })

    const cells = screen.getAllByRole('button').filter(btn => 
      btn.textContent?.includes('?')
    )

    // Click first cell
    fireEvent.click(cells[0])

    await waitFor(() => {
      expect(screen.getByTestId('pokemon-selector')).toBeInTheDocument()
    })

    // Close selector without selecting
    fireEvent.click(screen.getByTestId('close-selector'))

    await waitFor(() => {
      expect(screen.queryByTestId('pokemon-selector')).not.toBeInTheDocument()
    })

    // Cell should remain empty
    expect(cells[0].textContent).toContain('?')
  })

  it('should prevent duplicate Pokemon selection', async () => {
    render(<PuzzleGrid size="2x2" />)

    await waitFor(() => {
      expect(screen.getByText('Fire')).toBeInTheDocument()
    })

    const cells = screen.getAllByRole('button').filter(btn => 
      btn.textContent?.includes('?')
    )

    // Select Pikachu in first cell
    fireEvent.click(cells[0])
    await waitFor(() => {
      expect(screen.getByTestId('pokemon-selector')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByText(mockPikachu.name))

    await waitFor(() => {
      expect(screen.getByText(mockPikachu.name)).toBeInTheDocument()
    })

    // Try to select Pikachu in second cell - should show error
    fireEvent.click(cells[1])
    await waitFor(() => {
      expect(screen.getByTestId('pokemon-selector')).toBeInTheDocument()
    })
    // Click on the pikachu button in the selector (not the one in the grid)
    const pokemonButtons = screen.getAllByText(mockPikachu.name)
    const selectorButton = pokemonButtons.find(button => 
      button.closest('[data-testid="pokemon-options"]') !== null
    )
    fireEvent.click(selectorButton!)

    // Should show duplicate error message
    await waitFor(() => {
      expect(screen.getByText(/already used/)).toBeInTheDocument()
    })
  })

  it('should show hints when requested', async () => {
    render(<PuzzleGrid size="2x2" />)

    await waitFor(() => {
      expect(screen.getByText('💡')).toBeInTheDocument()
    })

    // Click hint button
    fireEvent.click(screen.getByText('💡'))

    // Should show hint instructions
    await waitFor(() => {
      expect(screen.getByText(/Click a cell to get a hint/)).toBeInTheDocument()
    })

    // Click a cell for hint
    const cells = screen.getAllByRole('button').filter(btn => 
      btn.textContent?.includes('?')
    )
    fireEvent.click(cells[0])

    // Should show hint information
    await waitFor(() => {
      expect(screen.getByText(/Getting hint|Try:/)).toBeInTheDocument()
    })

    // Hint counter should increment
    expect(screen.getByText('Hints')).toBeInTheDocument()
  })

  it('should generate new puzzle when requested', async () => {
    const { puzzleGenerator } = require('@/lib/puzzleGenerator')
    render(<PuzzleGrid size="2x2" />)

    await waitFor(() => {
      expect(screen.getByText('New Puzzle')).toBeInTheDocument()
    })

    // Click new puzzle button
    fireEvent.click(screen.getByText('New Puzzle'))

    // Should call generate puzzle again
    expect(puzzleGenerator.generateRandomPuzzle).toHaveBeenCalledTimes(2) // Initial + new puzzle
  })

  it('should track game statistics', async () => {
    render(<PuzzleGrid size="2x2" />)

    await waitFor(() => {
      expect(screen.getByText('Guesses')).toBeInTheDocument()
      expect(screen.getByText('Time')).toBeInTheDocument()
      expect(screen.getByText('Hints')).toBeInTheDocument()
    })

    // All should start at 0
    const statValues = screen.getAllByText('0')
    expect(statValues.length).toBeGreaterThan(0)
  })

  it('should handle puzzle generation errors gracefully', async () => {
    const { puzzleGenerator } = require('@/lib/puzzleGenerator')
    puzzleGenerator.generateRandomPuzzle.mockRejectedValueOnce(new Error('Failed'))

    render(<PuzzleGrid size="2x2" />)

    // Should show error state
    await waitFor(() => {
      expect(screen.getByText('Failed to generate puzzle')).toBeInTheDocument()
    }, { timeout: 5000 })
  })
})
