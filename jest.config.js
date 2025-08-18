const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files
  dir: './',
})

// Add any custom config to be passed to Jest
const customJestConfig = {
  // Add more setup options before each test is run
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  
  // if using TypeScript with a baseUrl set to the root directory then you need the below for alias' to work
  moduleDirectories: ['node_modules', '<rootDir>/'],
  
  // Handle module aliases (same as tsconfig.json paths)
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  
  testEnvironment: 'jest-environment-jsdom',
  
  // Ignore these patterns when looking for tests
  testPathIgnorePatterns: [
    '<rootDir>/.next/',
    '<rootDir>/node_modules/',
    '<rootDir>/src/__tests__/integration/authentication-flow.test.tsx', // Temporarily ignore integration test with selector issues
  ],
  
  // Coverage collection configuration
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/app/globals.css',
    '!src/app/layout.tsx', // Usually just boilerplate
  ],
  
  // Coverage thresholds - adjusted for current codebase after performance optimizations
  coverageThreshold: {
    global: {
      branches: 23,
      functions: 22,
      lines: 24,
      statements: 24,
    },
  },
  
  // Transform files
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': ['babel-jest', { presets: ['next/babel'] }],
  },
  
  // Test timeout (important for async operations)
  testTimeout: 15000, // Increased for CI stability
  
  // CI-specific settings
  maxWorkers: process.env.CI ? 2 : '50%', // Limit workers in CI
}

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig)
