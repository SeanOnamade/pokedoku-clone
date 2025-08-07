# Testing Guide for Pokédoku

This document outlines the comprehensive testing strategy implemented for the Pokédoku application.

## 🎯 Testing Philosophy

Our testing approach follows the **Testing Trophy** pattern:
- **70% Integration Tests** - Testing user workflows and component interactions
- **20% Unit Tests** - Testing individual functions and utilities
- **10% End-to-End Tests** - Testing complete user journeys

## 🛠️ Testing Stack

- **Jest** - Test runner and assertion library
- **React Testing Library** - Component testing utilities
- **Jest DOM** - Custom Jest matchers for DOM testing
- **MSW (Mock Service Worker)** - API mocking for integration tests

## 📁 Test Structure

```
src/__tests__/
├── components/           # Component tests
│   ├── PokemonSelector.test.tsx
│   └── PuzzleGrid.test.tsx
├── lib/                 # Utility function tests
│   ├── constraints.test.ts
│   ├── fuzzySearch.test.ts
│   └── supabase.test.ts
├── hooks/               # Custom hook tests
│   └── useDebounce.test.ts
├── integration/         # Workflow and integration tests
│   └── puzzle-workflow.test.tsx
├── performance/         # Performance benchmarks
│   └── search-performance.test.ts
└── utils/              # Test utilities and helpers
    ├── test-utils.tsx
    └── mock-data.ts
```

## 🚀 Running Tests

### Development Commands

```bash
# Run all tests once
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run tests for CI (no watch, with coverage)
npm run test:ci
```

### Test Categories

```bash
# Run specific test suites
npm test -- components
npm test -- lib
npm test -- integration
npm test -- performance

# Run specific test files
npm test PokemonSelector
npm test constraints
```

## 📊 Coverage Goals

Our coverage thresholds are set to ensure code quality:

- **Branches**: 70%
- **Functions**: 70%
- **Lines**: 70%
- **Statements**: 70%

## 🧪 Test Types & Examples

### 1. Unit Tests

Testing individual functions and utilities:

```typescript
// Example: Constraint validation
it('should validate type constraints correctly', () => {
  const fireConstraint = { type: 'pokemon_type', value: 'fire' }
  expect(ConstraintEngine.validateConstraint(mockCharizard, fireConstraint)).toBe(true)
})
```

### 2. Component Tests

Testing React components in isolation:

```typescript
// Example: Pokemon selector rendering
it('should render when open', () => {
  render(<PokemonSelector {...defaultProps} />)
  expect(screen.getByText('Select a Pokémon')).toBeInTheDocument()
})
```

### 3. Integration Tests

Testing complete user workflows:

```typescript
// Example: Complete puzzle workflow
it('should complete a full puzzle workflow', async () => {
  render(<PuzzleGrid size="2x2" />)
  
  // Click cell → Select Pokemon → Verify update
  fireEvent.click(cells[0])
  fireEvent.click(screen.getByText('pikachu'))
  
  expect(screen.getByText('pikachu')).toBeInTheDocument()
})
```

### 4. Hook Tests

Testing custom React hooks:

```typescript
// Example: Debounce hook testing
it('should debounce function calls', () => {
  const mockCallback = jest.fn()
  const { result } = renderHook(() => useDebounceCallback(mockCallback, 500))
  
  act(() => result.current('test'))
  act(() => jest.advanceTimersByTime(500))
  
  expect(mockCallback).toHaveBeenCalledWith('test')
})
```

### 5. Performance Tests

Ensuring the app performs well under load:

```typescript
// Example: Search performance
it('should handle large dataset search within reasonable time', async () => {
  const startTime = performance.now()
  const results = await enhancedPokemonSearch(largePokemonDataset, 'pokemon', 10)
  const duration = performance.now() - startTime
  
  expect(duration).toBeLessThan(100) // 100ms threshold
})
```

## 🎭 Mocking Strategy

### External Dependencies

We mock external services to ensure tests are:
- **Fast** - No network calls
- **Reliable** - No external dependencies
- **Deterministic** - Consistent results

```typescript
// Mock Supabase
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => mockSupabaseClient)
}))

// Mock PokeAPI
jest.mock('@/lib/pokeapi', () => ({
  pokeApiService: {
    searchPokemon: jest.fn(() => Promise.resolve([])),
  },
}))
```

### Component Mocking

Heavy components are mocked in integration tests:

```typescript
// Mock PokemonSelector for PuzzleGrid tests
jest.mock('@/components/PokemonSelector', () => {
  return function MockPokemonSelector({ isOpen, onSelect }: any) {
    if (!isOpen) return null
    return <button onClick={() => onSelect(mockPokemon)}>Select Pokemon</button>
  }
})
```

## 📋 Test Data

### Mock Data Structure

All test data is centralized in `mock-data.ts`:

```typescript
export const mockPikachu: Pokemon = {
  id: 25,
  name: 'pikachu',
  types: ['electric'],
  // ... complete Pokemon object
}

export const mockGeneratedPuzzle = {
  gridSize: '3x3',
  constraints: {
    rows: ['Fire', 'Water', 'Grass'],
    columns: ['Kanto', 'Johto', 'Hoenn'],
  },
  difficulty: 'medium',
}
```

## 🔄 CI/CD Integration

Tests run automatically on:
- **Pull Requests** - Ensuring new code doesn't break existing functionality
- **Main Branch Pushes** - Validating deployments
- **Multiple Node.js Versions** - Testing compatibility (18.x, 20.x)

### GitHub Actions Workflow

```yaml
- name: Run tests
  run: npm run test:ci

- name: Check types  
  run: npm run type-check

- name: Build
  run: npm run build
```

## 📈 Testing Best Practices

### 1. Test Naming

```typescript
// ✅ Good: Descriptive and specific
it('should validate type constraints correctly')
it('should handle search timeout gracefully')

// ❌ Bad: Vague or generic
it('should work')
it('test pokemon validation')
```

### 2. Arrange-Act-Assert Pattern

```typescript
it('should update cell when Pokemon is selected', async () => {
  // Arrange
  render(<PuzzleGrid size="2x2" />)
  
  // Act
  fireEvent.click(cells[0])
  fireEvent.click(screen.getByText('pikachu'))
  
  // Assert
  expect(screen.getByText('pikachu')).toBeInTheDocument()
})
```

### 3. Async Testing

```typescript
// ✅ Good: Proper async/await usage
it('should load search results', async () => {
  render(<PokemonSelector {...props} />)
  
  fireEvent.change(searchInput, { target: { value: 'pikachu' } })
  
  await waitFor(() => {
    expect(screen.getByText('pikachu')).toBeInTheDocument()
  })
})
```

### 4. User-Centric Testing

Test what users actually do, not implementation details:

```typescript
// ✅ Good: Testing user interactions
fireEvent.click(screen.getByText('Select Pokémon'))

// ❌ Bad: Testing implementation
expect(component.state.isOpen).toBe(true)
```

## 🐛 Debugging Tests

### Common Issues

1. **Async Operations**: Use `waitFor` for async updates
2. **Timer Mocking**: Use `jest.useFakeTimers()` for time-based tests
3. **Component Cleanup**: Ensure proper component unmounting

### Debugging Commands

```bash
# Debug specific test
npm test -- --verbose PokemonSelector

# Run single test
npm test -- --testNamePattern="should validate constraints"

# Debug with more output
npm test -- --verbose --no-coverage
```

## 📝 Writing New Tests

### Checklist for New Features

When adding new features, ensure you add:

- [ ] **Unit tests** for new utility functions
- [ ] **Component tests** for new React components  
- [ ] **Integration tests** for new user workflows
- [ ] **Performance tests** for heavy operations
- [ ] **Error handling tests** for failure scenarios

### Test Template

```typescript
describe('NewFeature', () => {
  beforeEach(() => {
    // Setup
  })

  afterEach(() => {
    // Cleanup
  })

  it('should handle happy path', () => {
    // Test main functionality
  })

  it('should handle edge cases', () => {
    // Test boundary conditions
  })

  it('should handle errors gracefully', () => {
    // Test error scenarios
  })
})
```

## 🎯 Testing Goals

Our comprehensive testing suite ensures:

- ✅ **Puzzle generation** works correctly
- ✅ **Search functionality** is fast and accurate
- ✅ **Constraint validation** is bulletproof
- ✅ **User interactions** flow smoothly
- ✅ **Error scenarios** are handled gracefully
- ✅ **Performance** remains optimal
- ✅ **Cross-browser compatibility** (via CI)

This testing strategy gives us confidence to ship new features quickly while maintaining a high-quality, bug-free experience for users! 🎮

