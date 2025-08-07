import { ConstraintEngine } from '@/lib/constraints'
import { mockPikachu, mockCharizard, mockMewtwo } from '../../test-utils/mock-data'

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
})

