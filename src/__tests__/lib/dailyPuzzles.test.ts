/**
 * Daily Puzzles API Tests
 * 
 * Tests for all daily puzzle functionality including:
 * - Puzzle fetching and saving
 * - User attempt management
 * - Score calculation
 * - Statistics tracking
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

// Create comprehensive mock chains for Supabase
const mockRpc = jest.fn();
const mockGetUser = jest.fn();
const mockSingle = jest.fn();

// Create a flexible mock that can handle any chaining
const createChainableMock = () => {
  const mock = jest.fn();
  mock.mockReturnValue(mock); // Return itself for chaining
  
  // Add specific methods
  mock.select = jest.fn().mockReturnValue(mock);
  mock.eq = jest.fn().mockReturnValue(mock);
  mock.single = mockSingle; // Use the external mockSingle
  mock.order = jest.fn().mockReturnValue(mock);
  mock.limit = jest.fn().mockReturnValue(mock);
  mock.upsert = jest.fn().mockReturnValue(mock);
  mock.insert = jest.fn().mockReturnValue(mock);
  
  return mock;
};

const mockFrom = jest.fn(() => createChainableMock());

const mockSupabase = {
  rpc: mockRpc,
  from: mockFrom,
  auth: {
    getUser: mockGetUser
  }
};

// Configure the mocks
const mockGenerateRandomPuzzle = jest.fn();

// Mock dependencies BEFORE importing the modules that use them
jest.mock('@/lib/supabase', () => ({
  supabase: mockSupabase
}));

jest.mock('@/lib/puzzleGenerator', () => ({
  generateRandomPuzzle: mockGenerateRandomPuzzle
}));

// Now import the modules that depend on the mocks
import {
  getTodaysPuzzle,
  getUserDailyAttempt,
  saveUserAttempt,
  generateDailyPuzzle,
  generateAllDailyPuzzles,
  checkDailyPuzzlesExist,
  calculateDailyPuzzleScore,
  getUserDailyStats,
  type DailyPuzzle,
  type DailyPuzzleAttempt
} from '@/lib/dailyPuzzles';

// Mock data
const mockDailyPuzzle: DailyPuzzle = {
  id: 1,
  date: '2024-01-15',
  grid_size: '3x3',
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

const mockUserAttempt: DailyPuzzleAttempt = {
  id: 1,
  daily_puzzle_id: 1,
  grid_state: [
    [{ name: 'Charmander', constraints: ['Fire', 'Kanto'], isCorrect: true, pokemonOptions: [] }],
  ],
  is_completed: false,
  hints_used: 1,
  started_at: '2024-01-15T10:00:00Z',
};

describe('Daily Puzzles API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

    describe('getTodaysPuzzle', () => {
    it('should fetch today\'s puzzle successfully', async () => {
      mockRpc.mockResolvedValueOnce({
        data: [mockDailyPuzzle],
        error: null
      });

      const result = await getTodaysPuzzle('3x3');
      
      expect(result).toEqual(mockDailyPuzzle);
      expect(mockRpc).toHaveBeenCalledWith('get_todays_puzzle', {
        puzzle_grid_size: '3x3'
      });
    });

    it('should return null when no puzzle exists', async () => {
      // Mock the RPC call to return empty
      mockRpc.mockResolvedValueOnce({
        data: [],
        error: null
      });

      // Mock the fallback direct query to also return empty
      mockSingle.mockResolvedValueOnce({
        data: null,
        error: { message: 'No rows found' }
      });

      // Mock the debugging query
      mockLimit.mockResolvedValueOnce({
        data: [],
        error: null
      });

      const result = await getTodaysPuzzle('3x3');
      
      expect(result).toBeNull();
    });

    it('should handle database errors gracefully', async () => {
      mockRpc.mockResolvedValueOnce({
        data: null,
        error: { message: 'Database error' }
      });

      const result = await getTodaysPuzzle('3x3');
      
      expect(result).toBeNull();
    });

    it('should use fallback when RPC returns no data but direct query succeeds', async () => {
      // Mock the RPC call to return empty
      mockRpc.mockResolvedValueOnce({
        data: [],
        error: null
      });

      // Mock the fallback direct query to succeed
      mockSingle.mockResolvedValueOnce({
        data: mockDailyPuzzle,
        error: null
      });

      const result = await getTodaysPuzzle('3x3');
      
      expect(result).toEqual(mockDailyPuzzle);
      expect(mockRpc).toHaveBeenCalledWith('get_todays_puzzle', {
        puzzle_grid_size: '3x3'
      });
      expect(mockSingle).toHaveBeenCalled();
    });

    it('should handle exceptions gracefully', async () => {
      mockRpc.mockRejectedValueOnce(new Error('Network error'));

      const result = await getTodaysPuzzle('3x3');
      
      expect(result).toBeNull();
    });
  });

  describe('getUserDailyAttempt', () => {
    it('should fetch user\'s attempt successfully', async () => {
      mockSupabase.rpc.mockResolvedValueOnce({
        data: [mockUserAttempt],
        error: null
      });

      const result = await getUserDailyAttempt('3x3');

      expect(result).toEqual(mockUserAttempt);
      expect(mockSupabase.rpc).toHaveBeenCalledWith('get_user_daily_attempt', {
        puzzle_grid_size: '3x3'
      });
    });

    it('should return null when no attempt exists', async () => {
      mockSupabase.rpc.mockResolvedValueOnce({
        data: [],
        error: null
      });

      const result = await getUserDailyAttempt('3x3');

      expect(result).toBeNull();
    });
  });

  describe('saveUserAttempt', () => {
    const mockGridState = [
      [{ name: 'Pikachu', constraints: ['Electric', 'Kanto'], isCorrect: true, pokemonOptions: [] }]
    ];

    beforeEach(() => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'user-123' } },
        error: null
      });
    });

    it('should save user attempt successfully', async () => {
      const savedAttempt = { ...mockUserAttempt, grid_state: mockGridState };
      
      mockSupabase.from.mockReturnValue({
        upsert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: savedAttempt,
              error: null
            })
          })
        })
      } as any);

      const result = await saveUserAttempt(1, mockGridState, 1, false);

      expect(result).toEqual(savedAttempt);
    });

    it('should handle completion correctly', async () => {
      const completedAttempt = { 
        ...mockUserAttempt, 
        is_completed: true, 
        completion_time: 120, 
        score: 850 
      };
      
      mockSupabase.from.mockReturnValue({
        upsert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: completedAttempt,
              error: null
            })
          })
        })
      } as any);

      const result = await saveUserAttempt(1, mockGridState, 1, true, 120, 850);

      expect(result?.is_completed).toBe(true);
      expect(result?.completion_time).toBe(120);
      expect(result?.score).toBe(850);
    });

    it('should return null when user not authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null
      });

      const result = await saveUserAttempt(1, mockGridState);

      expect(result).toBeNull();
    });
  });

  describe('generateDailyPuzzle', () => {
    beforeEach(() => {
      mockGenerateRandomPuzzle.mockReturnValue({
        puzzle: mockDailyPuzzle.puzzle_data,
        attempts: 5,
        usedFallback: false
      });

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockDailyPuzzle,
              error: null
            })
          })
        })
      } as any);
    });

    it('should generate and save daily puzzle successfully', async () => {
      const result = await generateDailyPuzzle('2024-01-15', '3x3', 'medium');

      expect(result).toEqual(mockDailyPuzzle);
      expect(mockGenerateRandomPuzzle).toHaveBeenCalledWith('3x3', 'medium');
    });

    it('should handle generation failure', async () => {
      mockGenerateRandomPuzzle.mockReturnValue({
        puzzle: null,
        attempts: 10,
        usedFallback: true
      });

      const result = await generateDailyPuzzle('2024-01-15', '3x3', 'medium');

      expect(result).toBeNull();
    });

    it('should save generation statistics', async () => {
      const insertMock = jest.fn().mockResolvedValue({ data: null, error: null });
      
      // Mock both puzzle insertion and stats insertion
      mockSupabase.from
        .mockReturnValueOnce({
          insert: jest.fn().mockReturnValue({
            select: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: mockDailyPuzzle,
                error: null
              })
            })
          })
        } as any)
        .mockReturnValueOnce({
          insert: insertMock
        } as any);

      await generateDailyPuzzle('2024-01-15', '3x3', 'medium');

      expect(insertMock).toHaveBeenCalled();
    });
  });

  describe('generateAllDailyPuzzles', () => {
    it('should generate puzzles for all grid sizes', async () => {
      // Mock successful generation for all sizes
      mockGenerateRandomPuzzle.mockReturnValue({
        puzzle: mockDailyPuzzle.puzzle_data,
        attempts: 5,
        usedFallback: false
      });

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockDailyPuzzle,
              error: null
            })
          })
        })
      } as any);

      const result = await generateAllDailyPuzzles('2024-01-15');

      expect(result.success).toBe(true);
      expect(result.puzzles).toHaveLength(3);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle partial failures', async () => {
      // Mock one failure
      mockGenerateRandomPuzzle
        .mockReturnValueOnce({
          puzzle: mockDailyPuzzle.puzzle_data,
          attempts: 5,
          usedFallback: false
        })
        .mockReturnValueOnce({
          puzzle: null,
          attempts: 10,
          usedFallback: true
        })
        .mockReturnValueOnce({
          puzzle: mockDailyPuzzle.puzzle_data,
          attempts: 3,
          usedFallback: false
        });

      mockSupabase.from.mockReturnValue({
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: mockDailyPuzzle,
              error: null
            })
          })
        })
      } as any);

      const result = await generateAllDailyPuzzles('2024-01-15');

      expect(result.success).toBe(false);
      expect(result.puzzles.filter(p => p !== null)).toHaveLength(2);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe('checkDailyPuzzlesExist', () => {
    it('should check puzzle existence correctly', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            data: [
              { grid_size: '2x2' },
              { grid_size: '3x3' }
            ],
            error: null
          })
        })
      } as any);

      const result = await checkDailyPuzzlesExist('2024-01-15');

      expect(result).toEqual({
        '2x2': true,
        '3x3': true,
        '4x4': false
      });
    });

    it('should handle database errors', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'Database error' }
          })
        })
      } as any);

      const result = await checkDailyPuzzlesExist('2024-01-15');

      expect(result).toEqual({
        '2x2': false,
        '3x3': false,
        '4x4': false
      });
    });
  });

  describe('calculateDailyPuzzleScore', () => {
    it('should calculate score correctly for fast completion', async () => {
      const score = calculateDailyPuzzleScore(0.7, 30, 0, '3x3');
      
      // Base: 700, Time bonus: (90-30)*2 = 120, Hint penalty: 0
      expect(score).toBe(820);
    });

    it('should calculate score correctly with hints penalty', async () => {
      const score = calculateDailyPuzzleScore(0.6, 60, 2, '3x3');
      
      // Base: 600, Time bonus: (90-60)*2 = 60, Hint penalty: 2*50 = 100
      expect(score).toBe(560);
    });

    it('should enforce minimum score', async () => {
      const score = calculateDailyPuzzleScore(0.1, 300, 10, '2x2');
      
      // Would be negative, but minimum is 100
      expect(score).toBe(100);
    });

    it('should scale time bonus by grid size', async () => {
      const score2x2 = calculateDailyPuzzleScore(0.5, 30, 0, '2x2');
      const score4x4 = calculateDailyPuzzleScore(0.5, 30, 0, '4x4');
      
      // 4x4 should have higher time bonus due to longer ideal time
      expect(score4x4).toBeGreaterThan(score2x2);
    });
  });

  describe('getUserDailyStats', () => {
    beforeEach(() => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: { id: 'user-123' } },
        error: null
      });
    });

    it('should calculate stats correctly', async () => {
      const mockAttempts = [
        { is_completed: true, completion_time: 120, score: 800, completed_at: '2024-01-15T12:00:00Z' },
        { is_completed: true, completion_time: 90, score: 900, completed_at: '2024-01-14T12:00:00Z' },
        { is_completed: true, completion_time: 150, score: 750, completed_at: '2024-01-13T12:00:00Z' }
      ];

      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: jest.fn().mockResolvedValue({
                data: mockAttempts,
                error: null
              })
            })
          })
        })
      } as any);

      const result = await getUserDailyStats();

      expect(result).toEqual({
        totalCompleted: 3,
        currentStreak: expect.any(Number),
        bestScore: 900,
        averageTime: 120 // (120+90+150)/3
      });
    });

    it('should return null for unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null
      });

      const result = await getUserDailyStats();

      expect(result).toBeNull();
    });

    it('should return default stats for new user', async () => {
      mockSupabase.from.mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: jest.fn().mockResolvedValue({
                data: [],
                error: null
              })
            })
          })
        })
      } as any);

      const result = await getUserDailyStats();

      expect(result).toEqual({
        totalCompleted: 0,
        currentStreak: 0,
        bestScore: 0,
        averageTime: 0
      });
    });
  });
});
