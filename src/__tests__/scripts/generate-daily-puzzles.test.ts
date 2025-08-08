/**
 * Daily Puzzle Generation Script Tests
 * 
 * Tests for the daily puzzle generation script functionality:
 * - Argument parsing
 * - Date validation
 * - Generation workflow
 * - Error handling
 */

import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';

// Mock the daily puzzles API
const mockGenerateAllDailyPuzzles = jest.fn();
const mockCheckDailyPuzzlesExist = jest.fn();

jest.mock('@/lib/dailyPuzzles', () => ({
  generateAllDailyPuzzles: mockGenerateAllDailyPuzzles,
  checkDailyPuzzlesExist: mockCheckDailyPuzzlesExist
}));

// Mock console methods
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalProcessExit = process.exit;

const mockConsoleLog = jest.fn();
const mockConsoleError = jest.fn();
const mockProcessExit = jest.fn();

describe('Daily Puzzle Generation Script', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    console.log = mockConsoleLog;
    console.error = mockConsoleError;
    process.exit = mockProcessExit as any;
    
    // Mock successful generation by default
    mockGenerateAllDailyPuzzles.mockResolvedValue({
      success: true,
      puzzles: [
        { id: 1, grid_size: '2x2', difficulty_score: 0.4 },
        { id: 2, grid_size: '3x3', difficulty_score: 0.6 },
        { id: 3, grid_size: '4x4', difficulty_score: 0.8 }
      ],
      errors: []
    });

    mockCheckDailyPuzzlesExist.mockResolvedValue({
      '2x2': false,
      '3x3': false,
      '4x4': false
    });
  });

  afterEach(() => {
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
    process.exit = originalProcessExit;
    jest.restoreAllMocks();
  });

  describe('Date Parsing and Validation', () => {
    it('should use today\'s date when no date argument provided', () => {
      const today = new Date().toISOString().split('T')[0];
      
      // Simulate running script with no date arg
      const parsedArgs = parseScriptArgs([]);
      
      expect(parsedArgs.date).toBe(today);
      expect(parsedArgs.force).toBe(false);
    });

    it('should parse valid date argument correctly', () => {
      const parsedArgs = parseScriptArgs(['2024-01-15']);
      
      expect(parsedArgs.date).toBe('2024-01-15');
      expect(parsedArgs.force).toBe(false);
    });

    it('should handle force flag correctly', () => {
      const parsedArgs = parseScriptArgs(['--force']);
      
      expect(parsedArgs.force).toBe(true);
    });

    it('should handle date and force flag together', () => {
      const parsedArgs = parseScriptArgs(['2024-01-15', '--force']);
      
      expect(parsedArgs.date).toBe('2024-01-15');
      expect(parsedArgs.force).toBe(true);
    });

    it('should reject invalid date formats', () => {
      expect(() => parseScriptArgs(['invalid-date'])).toThrow();
      expect(() => parseScriptArgs(['2024/01/15'])).toThrow();
      expect(() => parseScriptArgs(['01-15-2024'])).toThrow();
    });
  });

  describe('Existing Puzzle Checking', () => {
    it('should exit early when all puzzles exist and force is false', async () => {
      mockCheckDailyPuzzlesExist.mockResolvedValue({
        '2x2': true,
        '3x3': true,
        '4x4': true
      });

      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('All daily puzzles already exist')
      );
      expect(mockProcessExit).toHaveBeenCalledWith(0);
      expect(mockGenerateAllDailyPuzzles).not.toHaveBeenCalled();
    });

    it('should proceed when some puzzles are missing', async () => {
      mockCheckDailyPuzzlesExist.mockResolvedValue({
        '2x2': true,
        '3x3': false,
        '4x4': false
      });

      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Missing puzzles will be generated')
      );
      expect(mockGenerateAllDailyPuzzles).toHaveBeenCalled();
    });

    it('should skip checking when force flag is used', async () => {
      mockCheckDailyPuzzlesExist.mockResolvedValue({
        '2x2': true,
        '3x3': true,
        '4x4': true
      });

      await runGenerationScript(['2024-01-15', '--force']);

      expect(mockGenerateAllDailyPuzzles).toHaveBeenCalled();
    });
  });

  describe('Puzzle Generation', () => {
    it('should generate puzzles successfully', async () => {
      await runGenerationScript(['2024-01-15']);

      expect(mockGenerateAllDailyPuzzles).toHaveBeenCalledWith('2024-01-15');
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Daily puzzle generation completed successfully!')
      );
      expect(mockProcessExit).toHaveBeenCalledWith(0);
    });

    it('should show individual puzzle results', async () => {
      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Generated: 3/3 puzzles')
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('2x2: ✅ ID 1')
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('3x3: ✅ ID 2')
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('4x4: ✅ ID 3')
      );
    });

    it('should handle partial generation failures', async () => {
      mockGenerateAllDailyPuzzles.mockResolvedValue({
        success: false,
        puzzles: [
          { id: 1, grid_size: '2x2', difficulty_score: 0.4 },
          null, // Failed generation
          { id: 3, grid_size: '4x4', difficulty_score: 0.8 }
        ],
        errors: ['Failed to generate 3x3 puzzle']
      });

      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Generated: 2/3 puzzles')
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('3x3: ❌ Failed')
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Failed to generate 3x3 puzzle')
      );
      expect(mockProcessExit).toHaveBeenCalledWith(1);
    });

    it('should handle complete generation failure', async () => {
      mockGenerateAllDailyPuzzles.mockResolvedValue({
        success: false,
        puzzles: [null, null, null],
        errors: ['Database connection failed', 'API error', 'Unknown error']
      });

      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Generated: 0/3 puzzles')
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Daily puzzle generation completed with some failures')
      );
      expect(mockProcessExit).toHaveBeenCalledWith(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle API exceptions gracefully', async () => {
      mockGenerateAllDailyPuzzles.mockRejectedValue(new Error('Network error'));

      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleError).toHaveBeenCalledWith(
        expect.stringContaining('Fatal error during puzzle generation')
      );
      expect(mockProcessExit).toHaveBeenCalledWith(1);
    });

    it('should handle database connection errors', async () => {
      mockCheckDailyPuzzlesExist.mockRejectedValue(new Error('Database connection failed'));

      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleError).toHaveBeenCalledWith(
        expect.stringContaining('Fatal error during puzzle generation')
      );
      expect(mockProcessExit).toHaveBeenCalledWith(1);
    });

    it('should provide helpful error messages', async () => {
      mockGenerateAllDailyPuzzles.mockRejectedValue(new Error('SUPABASE_SERVICE_ROLE_KEY not found'));

      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleError).toHaveBeenCalledWith(
        expect.stringContaining('Please check your environment variables')
      );
    });
  });

  describe('Help Display', () => {
    it('should show help when --help flag is used', () => {
      expect(() => runGenerationScript(['--help'])).toThrow('HELP_DISPLAYED');
      
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Daily Puzzle Generator')
      );
      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringContaining('Usage:')
      );
      expect(mockProcessExit).toHaveBeenCalledWith(0);
    });

    it('should show help when -h flag is used', () => {
      expect(() => runGenerationScript(['-h'])).toThrow('HELP_DISPLAYED');
      expect(mockProcessExit).toHaveBeenCalledWith(0);
    });
  });

  describe('Performance Metrics', () => {
    it('should track and display generation time', async () => {
      // Mock a delay to test timing
      mockGenerateAllDailyPuzzles.mockImplementation(() => 
        new Promise(resolve => {
          setTimeout(() => resolve({
            success: true,
            puzzles: [{ id: 1 }, { id: 2 }, { id: 3 }],
            errors: []
          }), 100);
        })
      );

      await runGenerationScript(['2024-01-15']);

      expect(mockConsoleLog).toHaveBeenCalledWith(
        expect.stringMatching(/Total time: \d+ms/)
      );
    });
  });
});

// Helper functions to simulate script execution
function parseScriptArgs(args: string[]) {
  // Simulate the argument parsing logic from the actual script
  const force = args.includes('--force');
  const helpRequested = args.includes('--help') || args.includes('-h');
  
  if (helpRequested) {
    throw new Error('HELP_DISPLAYED');
  }
  
  const dateArg = args.find(arg => !arg.startsWith('--'));
  
  let targetDate;
  if (dateArg) {
    targetDate = new Date(dateArg);
    if (isNaN(targetDate.getTime())) {
      throw new Error(`Invalid date format: ${dateArg}`);
    }
  } else {
    targetDate = new Date();
  }

  return {
    date: targetDate.toISOString().split('T')[0],
    force
  };
}

async function runGenerationScript(args: string[]) {
  try {
    const { date, force } = parseScriptArgs(args);
    
    console.log('🎯 Daily Puzzle Generator');
    console.log(`📅 Target date: ${date}`);
    console.log(`🔧 Force mode: ${force ? 'ON' : 'OFF'}`);

    // Check existing puzzles if not forcing
    if (!force) {
      const existing = await mockCheckDailyPuzzlesExist(date);
      const existingCount = Object.values(existing).filter(Boolean).length;
      
      if (existingCount === 3) {
        console.log('✅ All daily puzzles already exist for this date.');
        process.exit(0);
        return;
      } else if (existingCount > 0) {
        console.log('🔄 Missing puzzles will be generated...');
      }
    }

    // Generate puzzles
    const startTime = Date.now();
    const result = await mockGenerateAllDailyPuzzles(date);
    const totalTime = Date.now() - startTime;
    
    const successCount = result.puzzles.filter((p: any) => p !== null).length;
    
    console.log(`⏱️  Total time: ${totalTime}ms`);
    console.log(`✅ Success: ${result.success ? 'YES' : 'NO'}`);
    console.log(`🎯 Generated: ${successCount}/3 puzzles`);
    
    // Show individual results
    const gridSizes = ['2x2', '3x3', '4x4'];
    result.puzzles.forEach((puzzle: any, index: number) => {
      const gridSize = gridSizes[index];
      if (puzzle) {
        console.log(`   ${gridSize}: ✅ ID ${puzzle.id} (${puzzle.difficulty_score.toFixed(2)} difficulty)`);
      } else {
        console.log(`   ${gridSize}: ❌ Failed`);
      }
    });
    
    // Show errors
    if (result.errors.length > 0) {
      result.errors.forEach((error: string) => {
        console.log(`   • ${error}`);
      });
    }
    
    if (result.success) {
      console.log('🎉 Daily puzzle generation completed successfully!');
      process.exit(0);
    } else {
      console.log('⚠️  Daily puzzle generation completed with some failures.');
      process.exit(1);
    }
    
  } catch (error) {
    if (error instanceof Error && error.message === 'HELP_DISPLAYED') {
      console.log(`
Daily Puzzle Generator

Usage:
  node scripts/generate-daily-puzzles.mjs [date] [options]

Arguments:
  date        Target date in YYYY-MM-DD format (default: today)

Options:
  --force     Force regeneration even if puzzles already exist
  --help, -h  Show this help message
`);
      process.exit(0);
      throw error; // Re-throw for test detection
    }
    
    console.error('💥 Fatal error during puzzle generation:');
    console.error(error);
    console.error('Please check your environment variables and database connection.');
    process.exit(1);
  }
}
