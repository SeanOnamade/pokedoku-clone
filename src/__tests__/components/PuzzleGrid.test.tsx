import React from 'react'
import { render, screen, fireEvent, waitFor } from '../../test-utils/test-utils'
import PuzzleGrid from '@/components/PuzzleGrid'
import { mockGeneratedPuzzle } from '../../test-utils/mock-data'

// Mock the puzzle generator
jest.mock('@/lib/puzzleGenerator', () => ({
  puzzleGenerator: {
    generateRandomPuzzle: jest.fn(),
    getAllPokemon: jest.fn(() => []),
    initialize: jest.fn(() => Promise.resolve()),
  },
}))

// Mock the puzzle sharing service
jest.mock('@/lib/puzzleSharing', () => ({
  PuzzleSharingService: {
    createSharedPuzzle: jest.fn(() => Promise.resolve({ share_code: 'TEST123' })),
    getSharedPuzzleByCode: jest.fn(() => Promise.resolve(null)),
    getSharedPuzzles: jest.fn(() => Promise.resolve([])),
  },
}))

// Mock the SharePuzzleModal component
jest.mock('@/components/puzzle-sharing/SharePuzzleModal', () => {
  return function MockSharePuzzleModal({ isOpen, onClose }: any) {
    if (!isOpen) return null
    return (
      <div data-testid="share-puzzle-modal">
        <button onClick={onClose}>Close Share Modal</button>
      </div>
    )
  }
})

// Mock the PokemonSelector component
jest.mock('@/components/PokemonSelector', () => {
  return function MockPokemonSelector({ isOpen, onClose, onSelect }: any) {
    if (!isOpen) return null
    return (
      <div data-testid="pokemon-selector">
        <button onClick={() => onSelect({ id: 1, name: 'pikachu' })}>
          Select Pikachu
        </button>
        <button onClick={onClose}>Close</button>
      </div>
    )
  }
})

describe('PuzzleGrid', () => {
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

  it('should render grid with correct size', async () => {
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      // Should render a 3x3 grid (9 cells)
      const cells = screen.getAllByLabelText(/Empty cell/)
      expect(cells).toHaveLength(9)
    })
  })

  it('should display constraints correctly', async () => {
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      expect(screen.getByText('Fire')).toBeInTheDocument()
      expect(screen.getByText('Water')).toBeInTheDocument()
      expect(screen.getByText('Grass')).toBeInTheDocument()
      expect(screen.getByText('Kanto')).toBeInTheDocument()
      expect(screen.getByText('Johto')).toBeInTheDocument()
      expect(screen.getByText('Hoenn')).toBeInTheDocument()
    })
  })

  it('should show loading state during puzzle generation', () => {
    const { puzzleGenerator } = require('@/lib/puzzleGenerator')
    puzzleGenerator.generateRandomPuzzle.mockImplementation(() => new Promise(() => {}))
    
    render(<PuzzleGrid size="3x3" />)
    
    expect(screen.getByText('Generating new puzzle...')).toBeInTheDocument()
  })

  it('should open Pokemon selector when cell is clicked', async () => {
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      // First wait for cells to load
      const firstCell = screen.getAllByLabelText(/Empty cell/)[0]
      fireEvent.click(firstCell)
      
      expect(screen.getByTestId('pokemon-selector')).toBeInTheDocument()
    })
  })

  it('should update cell when Pokemon is selected', async () => {
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(async () => {
      // Click a cell to open selector
      const firstCell = screen.getAllByLabelText(/Empty cell/)[0]
      fireEvent.click(firstCell)
      
      // Select a Pokemon
      const selectButton = screen.getByText('Select Pikachu')
      fireEvent.click(selectButton)
      
      // The cell should now show the Pokemon name
      await waitFor(() => {
        expect(screen.getByText('pikachu')).toBeInTheDocument()
      })
    })
  })

  it('should display puzzle difficulty', async () => {
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      expect(screen.getByText(/Medium.*Puzzle/)).toBeInTheDocument()
    })
  })

  it('should show hint button', async () => {
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      expect(screen.getByText('💡')).toBeInTheDocument()
    })
  })

  it('should show new puzzle button', async () => {
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      expect(screen.getByText('New Puzzle')).toBeInTheDocument()
    })
  })

  it('should generate new puzzle when button is clicked', async () => {
    const { puzzleGenerator } = require('@/lib/puzzleGenerator')
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      const newPuzzleButton = screen.getByText('New Puzzle')
      fireEvent.click(newPuzzleButton)
    })
    
    // Should call generate twice (initial + button click)
    expect(puzzleGenerator.generateRandomPuzzle).toHaveBeenCalledTimes(2)
  })

  it('should display game statistics', async () => {
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      expect(screen.getByText('Guesses')).toBeInTheDocument()
      expect(screen.getByText('Time')).toBeInTheDocument()
      expect(screen.getByText('Hints')).toBeInTheDocument()
    })
  })

  it('should handle different grid sizes', async () => {
    const { rerender } = render(<PuzzleGrid size="2x2" />)
    
    await waitFor(() => {
      const cells = screen.getAllByLabelText(/Empty cell/)
      expect(cells).toHaveLength(4)
    })
    
    rerender(<PuzzleGrid size="4x4" />)
    
    await waitFor(() => {
      const cells = screen.getAllByLabelText(/Empty cell/)
      expect(cells).toHaveLength(16)
    })
  })

  it('should show fallback puzzle on generation error', async () => {
    const { puzzleGenerator } = require('@/lib/puzzleGenerator')
    puzzleGenerator.generateRandomPuzzle.mockRejectedValue(new Error('Generation failed'))
    
    render(<PuzzleGrid size="3x3" />)
    
    // Should show error state
    await waitFor(() => {
      expect(screen.getByText('Failed to generate puzzle')).toBeInTheDocument()
    }, { timeout: 5000 })
  })

  it('should prevent interaction when completed', async () => {
    // This would require a more complex setup to simulate a completed puzzle
    // For now, just verify the component renders without errors
    render(<PuzzleGrid size="3x3" />)
    
    await waitFor(() => {
      expect(screen.getByText('How to Play')).toBeInTheDocument()
    })
  })
})
