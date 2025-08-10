import { convertSupabasePokemonToPokemon } from '@/lib/supabase'
import { mockSupabasePokemon } from '../../test-utils/mock-data'

// Mock Supabase client
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(),
        })),
        or: jest.fn(() => ({
          order: jest.fn(() => ({
            limit: jest.fn(),
          })),
        })),
        order: jest.fn(() => ({
          range: jest.fn(),
        })),
      })),
    })),
    rpc: jest.fn(),
    auth: {
      getSession: jest.fn(),
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } }
      }))
    }
  }))
}))

describe('Supabase Utils', () => {
  describe('convertSupabasePokemonToPokemon', () => {
    it('should convert SupabasePokemon to Pokemon correctly', () => {
      const result = convertSupabasePokemonToPokemon(mockSupabasePokemon)
      
      expect(result).toEqual({
        id: mockSupabasePokemon.pokedex_number,
        name: mockSupabasePokemon.name,
        types: mockSupabasePokemon.types,
        generation: mockSupabasePokemon.generation,
        region: mockSupabasePokemon.region,
        height: mockSupabasePokemon.height,
        weight: mockSupabasePokemon.weight,
        stats: mockSupabasePokemon.base_stats,
        evolution_chain_id: 0,
        evolution_stage: 'first', // Now returns string directly
        abilities: mockSupabasePokemon.abilities,
        hidden_ability: '',
        sprite_url: mockSupabasePokemon.sprite_url,
        color: 'unknown',
        is_legendary: mockSupabasePokemon.is_legendary,
        is_mythical: mockSupabasePokemon.is_mythical,
        is_baby: false,
        is_starter: false,
        is_ultra_beast: false,
        is_fossil: false,
        base_stat_total: 320
      })
    })

    it('should handle missing optional fields', () => {
      const incompleteSupabasePokemon = {
        ...mockSupabasePokemon,
        height: undefined,
        weight: undefined,
        base_stats: undefined,
        abilities: undefined,
        sprite_url: undefined,
      }
      
      const result = convertSupabasePokemonToPokemon(incompleteSupabasePokemon)
      
      expect(result.height).toBe(0)
      expect(result.weight).toBe(0)
      expect(result.stats).toEqual({
        hp: 0, attack: 0, defense: 0, 
        special_attack: 0, special_defense: 0, speed: 0
      })
      expect(result.abilities).toEqual([])
      expect(result.sprite_url).toBe('')
      expect(result.base_stat_total).toBe(0)
    })

    it('should map evolution stages correctly', () => {
      const testCases = [
        { evolution_stage: 'basic' as const, expected: 'basic' },
        { evolution_stage: 'first' as const, expected: 'first' },
        { evolution_stage: 'second' as const, expected: 'second' },
        { evolution_stage: 'final' as const, expected: 'final' },
      ]

      testCases.forEach(({ evolution_stage, expected }) => {
        const testPokemon = { ...mockSupabasePokemon, evolution_stage }
        const result = convertSupabasePokemonToPokemon(testPokemon)
        expect(result.evolution_stage).toBe(expected)
      })
    })
  })
})

