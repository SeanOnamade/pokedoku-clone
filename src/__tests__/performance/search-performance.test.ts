import { enhancedPokemonSearch } from '@/lib/fuzzySearch'
import { mockPokemonList } from '../../test-utils/mock-data'

// Create a larger dataset for performance testing
const createLargePokemonDataset = (size: number) => {
  const largePokemonList = []
  for (let i = 0; i < size; i++) {
    largePokemonList.push({
      ...mockPokemonList[i % mockPokemonList.length],
      id: i + 1,
      name: `pokemon-${i + 1}`,
    })
  }
  return largePokemonList
}

describe('Search Performance Tests', () => {
  const largePokemonDataset = createLargePokemonDataset(1000)

  it('should handle large dataset search within reasonable time', async () => {
    const startTime = performance.now()
    
    const results = await enhancedPokemonSearch(largePokemonDataset, 'pokemon', 10)
    
    const endTime = performance.now()
    const duration = endTime - startTime
    
    // Should complete within 100ms for 1000 Pokemon
    expect(duration).toBeLessThan(100)
    expect(results.length).toBeLessThanOrEqual(10)
  })

  it('should handle multiple rapid searches', async () => {
    const searchQueries = ['pika', 'char', 'blast', 'venu', 'mew']
    const promises = searchQueries.map(query => 
      enhancedPokemonSearch(largePokemonDataset, query, 5)
    )
    
    const startTime = performance.now()
    const results = await Promise.all(promises)
    const endTime = performance.now()
    
    const duration = endTime - startTime
    
    // Multiple searches should complete within 200ms
    expect(duration).toBeLessThan(200)
    expect(results).toHaveLength(searchQueries.length)
  })

  it('should maintain performance with empty results', async () => {
    const startTime = performance.now()
    
    const results = await enhancedPokemonSearch(largePokemonDataset, 'nonexistent', 10)
    
    const endTime = performance.now()
    const duration = endTime - startTime
    
    // Even empty searches should be fast
    expect(duration).toBeLessThan(100)
    expect(results).toHaveLength(0)
  })

  it('should handle very short queries efficiently', async () => {
    const startTime = performance.now()
    
    const results = await enhancedPokemonSearch(largePokemonDataset, 'p', 10)
    
    const endTime = performance.now()
    const duration = endTime - startTime
    
    // Short queries might return many results but should still be fast
    expect(duration).toBeLessThan(150)
    expect(results.length).toBeLessThanOrEqual(10)
  })

  it('should maintain consistent performance across multiple runs', async () => {
    const durations: number[] = []
    const iterations = 10
    
    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now()
      await enhancedPokemonSearch(largePokemonDataset, 'pokemon', 10)
      const endTime = performance.now()
      durations.push(endTime - startTime)
    }
    
    const averageDuration = durations.reduce((a, b) => a + b, 0) / durations.length
    const maxDuration = Math.max(...durations)
    
    // Average should be reasonable
    expect(averageDuration).toBeLessThan(50)
    // No single search should take too long
    expect(maxDuration).toBeLessThan(100)
  })
})

