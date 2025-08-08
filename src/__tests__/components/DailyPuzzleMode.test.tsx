/**
 * Daily Puzzle Mode Component Tests
 * 
 * Tests for the DailyPuzzleMode React component including:
 * - Loading states and error handling
 * - Puzzle display and interaction
 * - Progress saving and completion
 * - Statistics display
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { DailyPuzzleMode } from '@/components/DailyPuzzleMode';
import * as dailyPuzzlesApi from '@/lib/dailyPuzzles';

// Mock the daily puzzles API
jest.mock('@/lib/dailyPuzzles');

// Mock PuzzleGrid component
jest.mock('@/components/PuzzleGrid', () => {
  return function MockPuzzleGrid({ 
    puzzle, 
    initialGrid, 
    onGridChange, 
    onPuzzleComplete, 
    onHintUsed, 
    readonly 
  }: any) {
    return (
      <div data-testid="puzzle-grid">
        <div data-testid="puzzle-readonly">{readonly ? 'readonly' : 'interactive'}</div>
        <button 
          onClick={() => onGridChange?.([[{ name: 'Pikachu' }]])}
          data-testid="grid-change-btn"
        >
          Change Grid
        </button>
        <button 
          onClick={() => onPuzzleComplete?.([[{ name: 'Pikachu' }]])}
          data-testid="complete-btn"
        >
          Complete Puzzle
        </button>
        <button 
          onClick={() => onHintUsed?.()}
          data-testid="hint-btn"
        >
          Use Hint
        </button>
      </div>
    );
  };
});

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  Clock: () => <div data-testid="clock-icon">Clock</div>,
  Trophy: () => <div data-testid="trophy-icon">Trophy</div>,
  Flame: () => <div data-testid="flame-icon">Flame</div>,
  Target: () => <div data-testid="target-icon">Target</div>,
  Calendar: () => <div data-testid="calendar-icon">Calendar</div>,
}));

const mockDailyPuzzlesApi = dailyPuzzlesApi as jest.Mocked<typeof dailyPuzzlesApi>;

const mockPuzzle = {
  id: 1,
  date: '2024-01-15',
  grid_size: '3x3' as const,
  constraints_data: {
    rowConstraints: ['Fire', 'Water', 'Electric'],
    colConstraints: ['Kanto', 'Johto', 'Hoenn']
  },
  difficulty_score: 0.65,
  difficulty_breakdown: { easy: 2, medium: 4, hard: 3 },
  puzzle_data: {
    id: 'test-puzzle',
    rowConstraints: ['Fire', 'Water', 'Electric'],
    colConstraints: ['Kanto', 'Johto', 'Hoenn'],
    grid: [
      [{ name: '', constraints: ['Fire', 'Kanto'], isCorrect: false, pokemonOptions: [] }],
    ],
    difficulty: 0.65,
    difficultyBreakdown: { easy: 2, medium: 4, hard: 3 }
  }
};

const mockUserAttempt = {
  id: 1,
  daily_puzzle_id: 1,
  grid_state: [
    [{ name: 'Charmander', constraints: ['Fire', 'Kanto'], isCorrect: true, pokemonOptions: [] }],
  ],
  is_completed: false,
  hints_used: 1,
  started_at: '2024-01-15T10:00:00Z',
};

const mockUserStats = {
  totalCompleted: 5,
  currentStreak: 3,
  bestScore: 950,
  averageTime: 120
};

describe('DailyPuzzleMode', () => {
  const mockOnBack = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2024-01-15T12:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('Loading State', () => {
    it('should show loading spinner while fetching data', async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve(mockPuzzle), 1000))
      );

      render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);

      expect(screen.getByText('Loading today\'s daily puzzle...')).toBeInTheDocument();
      expect(screen.getByRole('status')).toBeInTheDocument(); // Loading spinner
    });

    it('should load puzzle and user data on mount', async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockResolvedValue(mockPuzzle);
      mockDailyPuzzlesApi.getUserDailyAttempt.mockResolvedValue(mockUserAttempt);
      mockDailyPuzzlesApi.getUserDailyStats.mockResolvedValue(mockUserStats);

      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(mockDailyPuzzlesApi.getTodaysPuzzle).toHaveBeenCalledWith('3x3');
        expect(mockDailyPuzzlesApi.getUserDailyAttempt).toHaveBeenCalledWith('3x3');
        expect(mockDailyPuzzlesApi.getUserDailyStats).toHaveBeenCalled();
      });
    });
  });

  describe('Error States', () => {
    it('should show error when no puzzle is available', async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockResolvedValue(null);
      mockDailyPuzzlesApi.getUserDailyAttempt.mockResolvedValue(null);
      mockDailyPuzzlesApi.getUserDailyStats.mockResolvedValue(null);

      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(screen.getByText('Daily Puzzle Unavailable')).toBeInTheDocument();
        expect(screen.getByText(/No daily puzzle is available for 3x3 today/)).toBeInTheDocument();
      });
    });

    it('should show back button in error state', async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockResolvedValue(null);
      mockDailyPuzzlesApi.getUserDailyAttempt.mockResolvedValue(null);
      mockDailyPuzzlesApi.getUserDailyStats.mockResolvedValue(null);

      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        const backButton = screen.getByText('Back to Game Selection');
        fireEvent.click(backButton);
        expect(mockOnBack).toHaveBeenCalled();
      });
    });

    it('should handle API errors gracefully', async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockRejectedValue(new Error('API Error'));
      mockDailyPuzzlesApi.getUserDailyAttempt.mockResolvedValue(null);
      mockDailyPuzzlesApi.getUserDailyStats.mockResolvedValue(null);

      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(screen.getByText('Daily Puzzle Unavailable')).toBeInTheDocument();
      });
    });
  });

  describe('Successful Puzzle Load', () => {
    beforeEach(async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockResolvedValue(mockPuzzle);
      mockDailyPuzzlesApi.getUserDailyAttempt.mockResolvedValue(mockUserAttempt);
      mockDailyPuzzlesApi.getUserDailyStats.mockResolvedValue(mockUserStats);
      mockDailyPuzzlesApi.saveUserAttempt.mockResolvedValue(mockUserAttempt);
    });

    it('should display puzzle header information', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(screen.getByText('Daily Puzzle')).toBeInTheDocument();
        expect(screen.getByText(/Monday, January 15, 2024/)).toBeInTheDocument();
      });
    });

    it('should display stats cards', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(screen.getByText('Time')).toBeInTheDocument();
        expect(screen.getByText('Hints Used')).toBeInTheDocument();
        expect(screen.getByText('Streak')).toBeInTheDocument();
        expect(screen.getByText('Best Score')).toBeInTheDocument();
        
        // Check stats values
        expect(screen.getByText('1')).toBeInTheDocument(); // hints used
        expect(screen.getByText('3')).toBeInTheDocument(); // streak
        expect(screen.getByText('950')).toBeInTheDocument(); // best score
      });
    });

    it('should display timer correctly', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      // Fast forward time to test timer
      act(() => {
        jest.advanceTimersByTime(5000); // 5 seconds
      });

      await waitFor(() => {
        // Should show elapsed time since start
        expect(screen.getByText(/\d+:\d{2}/)).toBeInTheDocument();
      });
    });

    it('should render puzzle grid', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(screen.getByTestId('puzzle-grid')).toBeInTheDocument();
        expect(screen.getByTestId('puzzle-readonly')).toHaveTextContent('interactive');
      });
    });

    it('should show difficulty information', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(screen.getByText(/Difficulty: 65%/)).toBeInTheDocument();
        expect(screen.getByText(/Grid Size: 3x3/)).toBeInTheDocument();
        expect(screen.getByText(/Daily puzzles reset at midnight UTC/)).toBeInTheDocument();
      });
    });
  });

  describe('User Interactions', () => {
    beforeEach(async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockResolvedValue(mockPuzzle);
      mockDailyPuzzlesApi.getUserDailyAttempt.mockResolvedValue(mockUserAttempt);
      mockDailyPuzzlesApi.getUserDailyStats.mockResolvedValue(mockUserStats);
      mockDailyPuzzlesApi.saveUserAttempt.mockResolvedValue(mockUserAttempt);
    });

    it('should save progress on grid change', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        const changeButton = screen.getByTestId('grid-change-btn');
        fireEvent.click(changeButton);
      });

      await waitFor(() => {
        expect(mockDailyPuzzlesApi.saveUserAttempt).toHaveBeenCalledWith(
          1,
          [[{ name: 'Pikachu' }]],
          1,
          false
        );
      });
    });

    it('should track hints used', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        const hintButton = screen.getByTestId('hint-btn');
        fireEvent.click(hintButton);
      });

      // Should increment hint count in UI
      await waitFor(() => {
        // The hints used should increment from initial 1 to 2
        expect(screen.getByText('2')).toBeInTheDocument();
      });
    });

    it('should handle puzzle completion', async () => {
      const completedAttempt = {
        ...mockUserAttempt,
        is_completed: true,
        completion_time: 120,
        score: 850
      };

      mockDailyPuzzlesApi.saveUserAttempt.mockResolvedValue(completedAttempt);
      mockDailyPuzzlesApi.calculateDailyPuzzleScore.mockReturnValue(850);

      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        const completeButton = screen.getByTestId('complete-btn');
        fireEvent.click(completeButton);
      });

      await waitFor(() => {
        expect(mockDailyPuzzlesApi.saveUserAttempt).toHaveBeenCalledWith(
          1,
          [[{ name: 'Pikachu' }]],
          1,
          true,
          expect.any(Number),
          850
        );
      });
    });

    it('should call onBack when back button is clicked', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        const backButton = screen.getByText('← Back');
        fireEvent.click(backButton);
        expect(mockOnBack).toHaveBeenCalled();
      });
    });
  });

  describe('Completed Puzzle State', () => {
    const completedAttempt = {
      ...mockUserAttempt,
      is_completed: true,
      completion_time: 120,
      score: 850
    };

    beforeEach(async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockResolvedValue(mockPuzzle);
      mockDailyPuzzlesApi.getUserDailyAttempt.mockResolvedValue(completedAttempt);
      mockDailyPuzzlesApi.getUserDailyStats.mockResolvedValue(mockUserStats);
    });

    it('should show completion banner', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(screen.getByText('Puzzle Completed!')).toBeInTheDocument();
        expect(screen.getByText(/Score: 850/)).toBeInTheDocument();
        expect(screen.getByText(/Time: 2:00/)).toBeInTheDocument();
      });
    });

    it('should make puzzle grid readonly when completed', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      await waitFor(() => {
        expect(screen.getByTestId('puzzle-readonly')).toHaveTextContent('readonly');
      });
    });

    it('should not update timer when completed', async () => {
      await act(async () => {
        render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);
      });

      // Fast forward time
      act(() => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        // Should show completion time, not current elapsed time
        expect(screen.getByText('2:00')).toBeInTheDocument();
      });
    });
  });

  describe('Grid Size Changes', () => {
    it('should reload data when grid size changes', async () => {
      mockDailyPuzzlesApi.getTodaysPuzzle.mockResolvedValue(mockPuzzle);
      mockDailyPuzzlesApi.getUserDailyAttempt.mockResolvedValue(mockUserAttempt);
      mockDailyPuzzlesApi.getUserDailyStats.mockResolvedValue(mockUserStats);

      const { rerender } = render(<DailyPuzzleMode gridSize="3x3" onBack={mockOnBack} />);

      await waitFor(() => {
        expect(mockDailyPuzzlesApi.getTodaysPuzzle).toHaveBeenCalledWith('3x3');
      });

      // Change grid size
      rerender(<DailyPuzzleMode gridSize="4x4" onBack={mockOnBack} />);

      await waitFor(() => {
        expect(mockDailyPuzzlesApi.getTodaysPuzzle).toHaveBeenCalledWith('4x4');
      });
    });
  });
});
