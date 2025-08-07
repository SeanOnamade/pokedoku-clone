import { FuzzySearchService, enhancedPokemonSearch } from '@/lib/fuzzySearch'
import { mockPokemonList, mockPikachu, mockCharizard } from '../../test-utils/mock-data'

describe('FuzzySearchService', () => {
  let fuzzySearchService: FuzzySearchService

  beforeEach(() => {
    fuzzySearchService = new FuzzySearchService()
    fuzzySearchService.initialize(mockPokemonList)
  })

  describe('initialization', () => {
    it('should initialize correctly', () => {
      expect(fuzzySearchService.isReady()).toBe(true)
    })

    it('should not be ready before initialization', () => {
      const newService = new FuzzySearchService()
      expect(newService.isReady()).toBe(false)
    })
  })

  describe('search', () => {
    it('should return empty array for empty query', () => {
      const results = fuzzySearchService.search('')
      expect(results).toHaveLength(0)
    })

    it('should return empty array for whitespace query', () => {
      const results = fuzzySearchService.search('   ')
      expect(results).toHaveLength(0)
    })

    it('should find exact matches', () => {
      const results = fuzzySearchService.search('pikachu')
      expect(results).toHaveLength(1)
      expect(results[0].name).toBe('pikachu')
    })

    it('should find fuzzy matches', () => {
      const results = fuzzySearchService.search('pikach')
      expect(results.length).toBeGreaterThan(0)
      expect(results.some(p => p.name === 'pikachu')).toBe(true)
    })

    it('should respect maxResults parameter', () => {
      const results = fuzzySearchService.search('char', 1)
      expect(results.length).toBeLessThanOrEqual(1)
    })

    it('should handle invalid maxResults gracefully', () => {
      const results = fuzzySearchService.search('pikachu', 0)
      expect(results).toHaveLength(0)
    })

    it('should filter null results', () => {
      const results = fuzzySearchService.search('pikachu')
      expect(results.every(pokemon => pokemon != null)).toBe(true)
    })
  })

  describe('getSearchStats', () => {
    it('should return search statistics', () => {
      const stats = fuzzySearchService.getSearchStats('pikachu')
      expect(stats).toHaveProperty('query', 'pikachu')
      expect(stats).toHaveProperty('resultCount')
      expect(stats).toHaveProperty('threshold')
      expect(typeof stats.resultCount).toBe('number')
    })

    it('should return empty stats for empty query', () => {
      const stats = fuzzySearchService.getSearchStats('')
      expect(stats.resultCount).toBe(0)
    })
  })
})

describe('enhancedPokemonSearch', () => {
  it('should return empty array for empty query', async () => {
    const results = await enhancedPokemonSearch(mockPokemonList, '')
    expect(results).toHaveLength(0)
  })

  it('should find exact matches first', async () => {
    const results = await enhancedPokemonSearch(mockPokemonList, 'pikachu')
    expect(results[0].name).toBe('pikachu')
  })

  it('should find prefix matches', async () => {
    const results = await enhancedPokemonSearch(mockPokemonList, 'char')
    expect(results.some(p => p.name === 'charizard')).toBe(true)
  })

  it('should respect maxResults parameter', async () => {
    const results = await enhancedPokemonSearch(mockPokemonList, 'a', 2)
    expect(results.length).toBeLessThanOrEqual(2)
  })

  it('should handle case insensitive search', async () => {
    const results = await enhancedPokemonSearch(mockPokemonList, 'PIKACHU')
    expect(results.some(p => p.name === 'pikachu')).toBe(true)
  })

  it('should remove duplicates', async () => {
    const duplicatedList = [...mockPokemonList, mockPikachu]
    const results = await enhancedPokemonSearch(duplicatedList, 'pikachu')
    const pikachuResults = results.filter(p => p.name === 'pikachu')
    expect(pikachuResults.length).toBe(1)
  })

  it('should combine different search strategies', async () => {
    const results = await enhancedPokemonSearch(mockPokemonList, 'mew', 5)
    // Should find "mewtwo" through substring matching
    expect(results.some(p => p.name === 'mewtwo')).toBe(true)
  })
})

