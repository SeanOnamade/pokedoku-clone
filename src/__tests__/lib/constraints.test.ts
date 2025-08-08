import { ConstraintEngine } from '@/lib/constraints'
import { mockPikachu, mockCharizard, mockMewtwo, mockGarchomp } from '../../test-utils/mock-data'

describe('ConstraintEngine', () => {
  describe('stringToConstraint', () => {
    it('should parse type constraints correctly', () => {
      const constraint = ConstraintEngine.stringToConstraint('Fire')
      expect(constraint).toEqual({
        type: 'pokemon_type',
        value: 'fire'
      })
    })

    it('should parse generation constraints correctly', () => {
      const constraint = ConstraintEngine.stringToConstraint('Gen 1')
      expect(constraint).toEqual({
        type: 'generation',
        value: '1'
      })
    })

    it('should parse region constraints correctly', () => {
      const constraint = ConstraintEngine.stringToConstraint('Kanto')
      expect(constraint).toEqual({
        type: 'region',
        value: 'kanto'
      })
    })

    it('should parse evolution stage constraints correctly', () => {
      const constraint = ConstraintEngine.stringToConstraint('Final')
      expect(constraint).toEqual({
        type: 'evolution_stage',
        value: 'final'
      })
    })

    it('should parse special category constraints correctly', () => {
      const constraint = ConstraintEngine.stringToConstraint('Legendary')
      expect(constraint).toEqual({
        type: 'special_category',
        value: 'legendary'
      })
    })

    // Critical tests for the pseudo-legendary parsing bug we fixed
    describe('pseudo-legendary vs legendary parsing', () => {
      it('should parse Pseudo-Legendary correctly (not as Legendary)', () => {
        const constraint = ConstraintEngine.stringToConstraint('Pseudo-Legendary')
        expect(constraint).toEqual({
          type: 'special_category',
          value: 'pseudo-legendary'
        })
      })

      it('should parse pseudo legendary (with space) correctly', () => {
        const constraint = ConstraintEngine.stringToConstraint('Pseudo Legendary')
        expect(constraint).toEqual({
          type: 'special_category',
          value: 'pseudo-legendary'
        })
      })

      it('should parse case variations of pseudo-legendary correctly', () => {
        const testCases = [
          'pseudo-legendary',
          'Pseudo-Legendary', 
          'PSEUDO-LEGENDARY',
          'pseudo legendary',
          'Pseudo Legendary',
          'PSEUDO LEGENDARY'
        ]
        
        testCases.forEach(input => {
          const constraint = ConstraintEngine.stringToConstraint(input)
          expect(constraint).toEqual({
            type: 'special_category',
            value: 'pseudo-legendary'
          })
        })
      })

      it('should distinguish between legendary and pseudo-legendary', () => {
        const legendaryConstraint = ConstraintEngine.stringToConstraint('Legendary')
        const pseudoLegendaryConstraint = ConstraintEngine.stringToConstraint('Pseudo-Legendary')
        
        expect(legendaryConstraint.value).toBe('legendary')
        expect(pseudoLegendaryConstraint.value).toBe('pseudo-legendary')
        expect(legendaryConstraint.value).not.toBe(pseudoLegendaryConstraint.value)
      })
    })

    it('should parse other special categories correctly', () => {
      const testCases = [
        { input: 'Mythical', expected: 'mythical' },
        { input: 'Baby', expected: 'baby' },
        { input: 'Fossil', expected: 'fossil' },
        { input: 'Starter', expected: 'starter' },
        { input: 'Ultra-Beast', expected: 'ultra-beast' },
        { input: 'Ultra Beast', expected: 'ultra-beast' }
      ]
      
      testCases.forEach(({ input, expected }) => {
        const constraint = ConstraintEngine.stringToConstraint(input)
        expect(constraint).toEqual({
          type: 'special_category',
          value: expected
        })
      })
    })

    it('should parse mechanics constraints correctly', () => {
      const constraint = ConstraintEngine.stringToConstraint('Single Type')
      expect(constraint).toEqual({
        type: 'mechanics',
        value: 'single_type'
      })
    })
  })

  describe('validateConstraint', () => {
    it('should validate type constraints correctly', () => {
      const fireConstraint = { type: 'pokemon_type' as const, value: 'fire' }
      const electricConstraint = { type: 'pokemon_type' as const, value: 'electric' }
      
      expect(ConstraintEngine.validateConstraint(mockCharizard, fireConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockPikachu, electricConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockPikachu, fireConstraint)).toBe(false)
    })

    it('should validate generation constraints correctly', () => {
      const gen1Constraint = { type: 'generation' as const, value: '1' }
      
      expect(ConstraintEngine.validateConstraint(mockPikachu, gen1Constraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockCharizard, gen1Constraint)).toBe(true)
    })

    it('should validate region constraints correctly', () => {
      const kantoConstraint = { type: 'region' as const, value: 'kanto' }
      
      expect(ConstraintEngine.validateConstraint(mockPikachu, kantoConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockCharizard, kantoConstraint)).toBe(true)
    })

    it('should validate legendary constraints correctly', () => {
      const legendaryConstraint = { type: 'special_category' as const, value: 'legendary' }
      
      expect(ConstraintEngine.validateConstraint(mockMewtwo, legendaryConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockPikachu, legendaryConstraint)).toBe(false)
    })

    // Critical validation tests for the pseudo-legendary bug we fixed
    it('should validate pseudo-legendary constraints correctly', () => {
      const pseudoLegendaryConstraint = { type: 'special_category' as const, value: 'pseudo-legendary' }
      
      // Garchomp should be pseudo-legendary (in our hardcoded list)
      expect(ConstraintEngine.validateConstraint(mockGarchomp, pseudoLegendaryConstraint)).toBe(true)
      
      // Regular Pokemon should not be pseudo-legendary
      expect(ConstraintEngine.validateConstraint(mockPikachu, pseudoLegendaryConstraint)).toBe(false)
      expect(ConstraintEngine.validateConstraint(mockCharizard, pseudoLegendaryConstraint)).toBe(false)
      
      // Legendary Pokemon should not be pseudo-legendary
      expect(ConstraintEngine.validateConstraint(mockMewtwo, pseudoLegendaryConstraint)).toBe(false)
    })

    it('should distinguish between legendary and pseudo-legendary validation', () => {
      const legendaryConstraint = { type: 'special_category' as const, value: 'legendary' }
      const pseudoLegendaryConstraint = { type: 'special_category' as const, value: 'pseudo-legendary' }
      
      // Mewtwo: legendary but not pseudo-legendary
      expect(ConstraintEngine.validateConstraint(mockMewtwo, legendaryConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockMewtwo, pseudoLegendaryConstraint)).toBe(false)
      
      // Garchomp: pseudo-legendary but not legendary
      expect(ConstraintEngine.validateConstraint(mockGarchomp, pseudoLegendaryConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockGarchomp, legendaryConstraint)).toBe(false)
      
      // Pikachu: neither legendary nor pseudo-legendary
      expect(ConstraintEngine.validateConstraint(mockPikachu, legendaryConstraint)).toBe(false)
      expect(ConstraintEngine.validateConstraint(mockPikachu, pseudoLegendaryConstraint)).toBe(false)
    })

    it('should validate mechanics constraints correctly', () => {
      const singleTypeConstraint = { type: 'mechanics' as const, value: 'single_type' }
      const twoTypesConstraint = { type: 'mechanics' as const, value: 'two_types' }
      
      expect(ConstraintEngine.validateConstraint(mockPikachu, singleTypeConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockCharizard, twoTypesConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockCharizard, singleTypeConstraint)).toBe(false)
    })
  })

  describe('validateMultipleConstraints', () => {
    it('should validate multiple constraints correctly', () => {
      const constraints = [
        { type: 'pokemon_type' as const, value: 'electric' },
        { type: 'generation' as const, value: '1' }
      ]
      
      expect(ConstraintEngine.validateMultipleConstraints(mockPikachu, constraints)).toBe(true)
      expect(ConstraintEngine.validateMultipleConstraints(mockCharizard, constraints)).toBe(false)
    })

    it('should return true for empty constraints array', () => {
      expect(ConstraintEngine.validateMultipleConstraints(mockPikachu, [])).toBe(true)
    })

    it('should handle complex constraint combinations', () => {
      const constraints = [
        { type: 'pokemon_type' as const, value: 'fire' },
        { type: 'region' as const, value: 'kanto' },
        { type: 'mechanics' as const, value: 'two_types' }
      ]
      
      expect(ConstraintEngine.validateMultipleConstraints(mockCharizard, constraints)).toBe(true)
      expect(ConstraintEngine.validateMultipleConstraints(mockPikachu, constraints)).toBe(false)
    })
  })

  // Integration tests - would have caught the original parsing bug
  describe('end-to-end constraint parsing and validation', () => {
    it('should parse and validate pseudo-legendary constraints correctly (integration test)', () => {
      // This test would have caught the original bug where "Pseudo-Legendary" 
      // was parsed as "legendary" instead of "pseudo-legendary"
      
      const parsedConstraint = ConstraintEngine.stringToConstraint('Pseudo-Legendary')
      
      // Verify parsing is correct
      expect(parsedConstraint.type).toBe('special_category')
      expect(parsedConstraint.value).toBe('pseudo-legendary')
      
      // Verify validation works with parsed constraint
      expect(ConstraintEngine.validateConstraint(mockGarchomp, parsedConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockMewtwo, parsedConstraint)).toBe(false)
      expect(ConstraintEngine.validateConstraint(mockPikachu, parsedConstraint)).toBe(false)
    })

    it('should handle the substring overlap case that caused the original bug', () => {
      // Test the exact scenario that was broken:
      // "Pseudo-Legendary" contains "legendary" but should not match "legendary"
      
      const pseudoConstraint = ConstraintEngine.stringToConstraint('Pseudo-Legendary')
      const legendaryConstraint = ConstraintEngine.stringToConstraint('Legendary')
      
      // These should be different constraints
      expect(pseudoConstraint.value).not.toBe(legendaryConstraint.value)
      expect(pseudoConstraint.value).toBe('pseudo-legendary')
      expect(legendaryConstraint.value).toBe('legendary')
      
      // They should validate differently
      expect(ConstraintEngine.validateConstraint(mockGarchomp, pseudoConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockGarchomp, legendaryConstraint)).toBe(false)
      
      expect(ConstraintEngine.validateConstraint(mockMewtwo, legendaryConstraint)).toBe(true)
      expect(ConstraintEngine.validateConstraint(mockMewtwo, pseudoConstraint)).toBe(false)
    })

    it('should handle all special category parsing edge cases', () => {
      // Test all the overlapping substring cases we could have
      const testCases = [
        { input: 'Legendary', expectedValue: 'legendary', shouldMatchMewtwo: true, shouldMatchGarchomp: false },
        { input: 'Pseudo-Legendary', expectedValue: 'pseudo-legendary', shouldMatchMewtwo: false, shouldMatchGarchomp: true },
        { input: 'Mythical', expectedValue: 'mythical', shouldMatchMewtwo: false, shouldMatchGarchomp: false },
        { input: 'Ultra-Beast', expectedValue: 'ultra-beast', shouldMatchMewtwo: false, shouldMatchGarchomp: false },
      ]
      
      testCases.forEach(({ input, expectedValue, shouldMatchMewtwo, shouldMatchGarchomp }) => {
        const constraint = ConstraintEngine.stringToConstraint(input)
        
        expect(constraint.type).toBe('special_category')
        expect(constraint.value).toBe(expectedValue)
        
        expect(ConstraintEngine.validateConstraint(mockMewtwo, constraint)).toBe(shouldMatchMewtwo)
        expect(ConstraintEngine.validateConstraint(mockGarchomp, constraint)).toBe(shouldMatchGarchomp)
      })
    })
  })
})

