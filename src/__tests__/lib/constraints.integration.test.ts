/**
 * Constraint Validation Integration Tests
 * 
 * Tests the real constraint validation logic with mock data
 */

import { describe, it, expect } from '@jest/globals';
import { ConstraintEngine } from '@/lib/constraints';
import { Pokemon } from '@/types';

// Create comprehensive mock Pokemon for testing
const mockPokemons: Pokemon[] = [
  {
    id: 25,
    name: 'pikachu',
    types: ['electric'],
    generation: 1,
    region: 'kanto',
    evolution_stage: 'basic',
    is_legendary: false,
    is_mythical: false,
    is_baby: false,
    is_starter: false,
    is_ultra_beast: false,
    is_fossil: false,
    base_stat_total: 320,
    stats: { hp: 35, attack: 55, defense: 40, special_attack: 50, special_defense: 50, speed: 90 },
    evolution_chain_id: 10,
    hidden_ability: 'lightning-rod',
    color: 'yellow',
    height: 4,
    weight: 60,
    abilities: ['static'],
    sprite_url: 'https://example.com/pikachu.png'
  },
  {
    id: 6,
    name: 'charizard',
    types: ['fire', 'flying'],
    generation: 1,
    region: 'kanto',
    evolution_stage: 'final',
    is_legendary: false,
    is_mythical: false,
    is_baby: false,
    is_starter: false,
    is_ultra_beast: false,
    is_fossil: false,
    base_stat_total: 534,
    stats: { hp: 78, attack: 84, defense: 78, special_attack: 109, special_defense: 85, speed: 100 },
    evolution_chain_id: 1,
    hidden_ability: 'solar-power',
    color: 'red',
    height: 17,
    weight: 905,
    abilities: ['blaze'],
    sprite_url: 'https://example.com/charizard.png'
  },
  {
    id: 150,
    name: 'mewtwo',
    types: ['psychic'],
    generation: 1,
    region: 'kanto',
    evolution_stage: 'basic',
    is_legendary: true,
    is_mythical: false,
    is_baby: false,
    is_starter: false,
    is_ultra_beast: false,
    is_fossil: false,
    base_stat_total: 680,
    stats: { hp: 106, attack: 110, defense: 90, special_attack: 154, special_defense: 90, speed: 130 },
    evolution_chain_id: 150,
    hidden_ability: 'unnerve',
    color: 'purple',
    height: 20,
    weight: 1220,
    abilities: ['pressure'],
    sprite_url: 'https://example.com/mewtwo.png'
  },
  {
    id: 445,
    name: 'garchomp',
    types: ['dragon', 'ground'],
    generation: 4,
    region: 'sinnoh',
    evolution_stage: 'final',
    is_legendary: false,
    is_mythical: false,
    is_baby: false,
    is_starter: false,
    is_ultra_beast: false,
    is_fossil: false,
    base_stat_total: 600, // Pseudo-legendary
    stats: { hp: 108, attack: 130, defense: 95, special_attack: 80, special_defense: 85, speed: 102 },
    evolution_chain_id: 443,
    hidden_ability: 'rough-skin',
    color: 'blue',
    height: 19,
    weight: 950,
    abilities: ['sand-veil'],
    sprite_url: 'https://example.com/garchomp.png'
  }
];

describe('Constraint Validation Integration', () => {
  describe('Type Constraints', () => {
    it('should validate single type correctly', () => {
      const electricConstraint = ConstraintEngine.stringToConstraint('Electric');
      
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], electricConstraint)).toBe(true); // Pikachu
      expect(ConstraintEngine.validateConstraint(mockPokemons[1], electricConstraint)).toBe(false); // Charizard
    });

    it('should validate dual types correctly', () => {
      const fireConstraint = ConstraintEngine.stringToConstraint('Fire');
      const flyingConstraint = ConstraintEngine.stringToConstraint('Flying');
      
      // Charizard is Fire/Flying
      expect(ConstraintEngine.validateConstraint(mockPokemons[1], fireConstraint)).toBe(true);
      expect(ConstraintEngine.validateConstraint(mockPokemons[1], flyingConstraint)).toBe(true);
      
      // Pikachu is Electric only
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], fireConstraint)).toBe(false);
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], flyingConstraint)).toBe(false);
    });
  });

  describe('Generation Constraints', () => {
    it('should validate generation correctly', () => {
      const gen1Constraint = ConstraintEngine.stringToConstraint('Gen 1');
      const gen4Constraint = ConstraintEngine.stringToConstraint('Gen 4');
      
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], gen1Constraint)).toBe(true); // Pikachu Gen 1
      expect(ConstraintEngine.validateConstraint(mockPokemons[3], gen1Constraint)).toBe(false); // Garchomp Gen 4
      expect(ConstraintEngine.validateConstraint(mockPokemons[3], gen4Constraint)).toBe(true); // Garchomp Gen 4
    });
  });

  describe('Region Constraints', () => {
    it('should validate region correctly', () => {
      const kantoConstraint = ConstraintEngine.stringToConstraint('Kanto');
      const sinnohConstraint = ConstraintEngine.stringToConstraint('Sinnoh');
      
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], kantoConstraint)).toBe(true); // Pikachu
      expect(ConstraintEngine.validateConstraint(mockPokemons[3], kantoConstraint)).toBe(false); // Garchomp
      expect(ConstraintEngine.validateConstraint(mockPokemons[3], sinnohConstraint)).toBe(true); // Garchomp
    });
  });

  describe('Evolution Stage Constraints', () => {
    it('should validate evolution stages correctly', () => {
      const basicConstraint = ConstraintEngine.stringToConstraint('Basic');
      const finalConstraint = ConstraintEngine.stringToConstraint('Final');
      
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], basicConstraint)).toBe(true); // Pikachu basic
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], finalConstraint)).toBe(false); // Pikachu not final
      expect(ConstraintEngine.validateConstraint(mockPokemons[1], finalConstraint)).toBe(true); // Charizard final
      expect(ConstraintEngine.validateConstraint(mockPokemons[1], basicConstraint)).toBe(false); // Charizard not basic
    });
  });

  describe('Special Category Constraints', () => {
    it('should validate legendary status correctly', () => {
      const legendaryConstraint = ConstraintEngine.stringToConstraint('Legendary');
      
      expect(ConstraintEngine.validateConstraint(mockPokemons[2], legendaryConstraint)).toBe(true); // Mewtwo
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], legendaryConstraint)).toBe(false); // Pikachu
    });

    it('should validate pseudo-legendary correctly', () => {
      const pseudoLegendaryConstraint = ConstraintEngine.stringToConstraint('Pseudo-Legendary');
      
      expect(ConstraintEngine.validateConstraint(mockPokemons[3], pseudoLegendaryConstraint)).toBe(true); // Garchomp
      expect(ConstraintEngine.validateConstraint(mockPokemons[0], pseudoLegendaryConstraint)).toBe(false); // Pikachu
      expect(ConstraintEngine.validateConstraint(mockPokemons[2], pseudoLegendaryConstraint)).toBe(false); // Mewtwo (legendary, not pseudo)
    });
  });

  describe('Constraint Parsing', () => {
    it('should parse all constraint types correctly', () => {
      const typeConstraint = ConstraintEngine.stringToConstraint('Fire');
      expect(typeConstraint.type).toBe('pokemon_type');
      expect(typeConstraint.value).toBe('fire');

      const genConstraint = ConstraintEngine.stringToConstraint('Gen 3');
      expect(genConstraint.type).toBe('generation');
      expect(genConstraint.value).toBe('3');

      const regionConstraint = ConstraintEngine.stringToConstraint('Hoenn');
      expect(regionConstraint.type).toBe('region');
      expect(regionConstraint.value).toBe('hoenn');

      const stageConstraint = ConstraintEngine.stringToConstraint('First');
      expect(stageConstraint.type).toBe('evolution_stage');
      expect(stageConstraint.value).toBe('first');

      const specialConstraint = ConstraintEngine.stringToConstraint('Mythical');
      expect(specialConstraint.type).toBe('special_category');
      expect(specialConstraint.value).toBe('mythical');
    });

    it('should handle edge cases in parsing', () => {
      // Test case sensitivity
      expect(() => ConstraintEngine.stringToConstraint('fire')).not.toThrow();
      expect(() => ConstraintEngine.stringToConstraint('FIRE')).not.toThrow();
      
      // Test pseudo-legendary parsing (should prioritize over legendary)
      const pseudoConstraint = ConstraintEngine.stringToConstraint('Pseudo-Legendary');
      expect(pseudoConstraint.value).toBe('pseudo-legendary');
      
      const legendaryConstraint = ConstraintEngine.stringToConstraint('Legendary');
      expect(legendaryConstraint.value).toBe('legendary');
    });
  });
});
