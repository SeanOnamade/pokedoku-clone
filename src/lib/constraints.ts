import { Pokemon, Constraint } from '@/types';

export class ConstraintEngine {
  /**
   * Validates if a Pokemon satisfies a given constraint
   */
  static validateConstraint(pokemon: Pokemon, constraint: Constraint): boolean {
    switch (constraint.type) {
      case 'pokemon_type':
        return pokemon.types.some(type => 
          type.toLowerCase() === constraint.value.toLowerCase()
        );

      case 'region':
        return pokemon.region.toLowerCase() === constraint.value.toLowerCase();

      case 'generation':
        // Handle both string and number values for generation
        const genValue = typeof constraint.value === 'number' 
          ? constraint.value 
          : parseInt(constraint.value as string);
        return pokemon.generation === genValue;

      case 'evolution_stage':
        if (constraint.value === 'basic') {
          return pokemon.evolution_stage === 1;
        }
        if (constraint.value === 'final') {
          return pokemon.evolution_stage >= 2; // Simplified - in real game would check if can evolve further
        }
        return false;

      case 'stat':
        return this.validateStatConstraint(pokemon, constraint.value);

      case 'physical_trait':
        return this.validatePhysicalTrait(pokemon, constraint.value);

      case 'ability':
        return pokemon.abilities.includes(constraint.value) || 
               pokemon.hidden_ability === constraint.value;

      default:
        return false;
    }
  }

  /**
   * Validates if a Pokemon satisfies multiple constraints (AND logic)
   */
  static validateMultipleConstraints(pokemon: Pokemon, constraints: Constraint[]): boolean {
    return constraints.every(constraint => 
      this.validateConstraint(pokemon, constraint)
    );
  }

  /**
   * Validates a stat-based constraint like "HP > 100" or "Speed < 80"
   */
  private static validateStatConstraint(pokemon: Pokemon, statExpression: string): boolean {
    const match = statExpression.match(/^(\w+)\s*([<>]=?)\s*(\d+)$/);
    if (!match) return false;

    const [, statName, operator, valueStr] = match;
    const targetValue = parseInt(valueStr);
    
    const statMap: Record<string, keyof typeof pokemon.stats> = {
      'hp': 'hp',
      'attack': 'attack',
      'defense': 'defense',
      'special_attack': 'special_attack',
      'special_defense': 'special_defense',
      'speed': 'speed',
    };

    const statKey = statMap[statName.toLowerCase()];
    if (!statKey) return false;

    const pokemonStat = pokemon.stats[statKey];

    switch (operator) {
      case '>':
        return pokemonStat > targetValue;
      case '>=':
        return pokemonStat >= targetValue;
      case '<':
        return pokemonStat < targetValue;
      case '<=':
        return pokemonStat <= targetValue;
      default:
        return false;
    }
  }

  /**
   * Validates physical trait constraints like "Weight > 100kg" or "Height < 1m"
   */
  private static validatePhysicalTrait(pokemon: Pokemon, traitExpression: string): boolean {
    // Handle legendary/mythical status
    if (traitExpression.toLowerCase() === 'legendary') {
      return pokemon.is_legendary;
    }
    if (traitExpression.toLowerCase() === 'mythical') {
      return pokemon.is_mythical;
    }

    // Handle color constraints
    if (traitExpression.toLowerCase().startsWith('color:')) {
      const color = traitExpression.split(':')[1].trim();
      return pokemon.color.toLowerCase() === color.toLowerCase();
    }

    // Handle weight constraints (in hectograms)
    const weightMatch = traitExpression.match(/^weight\s*([<>]=?)\s*(\d+)kg$/i);
    if (weightMatch) {
      const [, operator, valueStr] = weightMatch;
      const targetWeight = parseInt(valueStr) * 10; // Convert kg to hectograms
      
      switch (operator) {
        case '>':
          return pokemon.weight > targetWeight;
        case '>=':
          return pokemon.weight >= targetWeight;
        case '<':
          return pokemon.weight < targetWeight;
        case '<=':
          return pokemon.weight <= targetWeight;
        default:
          return false;
      }
    }

    // Handle height constraints (in decimeters)
    const heightMatch = traitExpression.match(/^height\s*([<>]=?)\s*(\d+(?:\.\d+)?)m$/i);
    if (heightMatch) {
      const [, operator, valueStr] = heightMatch;
      const targetHeight = parseFloat(valueStr) * 10; // Convert m to decimeters
      
      switch (operator) {
        case '>':
          return pokemon.height > targetHeight;
        case '>=':
          return pokemon.height >= targetHeight;
        case '<':
          return pokemon.height < targetHeight;
        case '<=':
          return pokemon.height <= targetHeight;
        default:
          return false;
      }
    }

    return false;
  }

  /**
   * Converts simple string constraints to Constraint objects
   */
  static stringToConstraint(constraintStr: string): Constraint {
    const lower = constraintStr.toLowerCase();
    
    // Pokemon types
    const types = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 
                   'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 
                   'dragon', 'dark', 'steel', 'fairy'];
    
    if (types.includes(lower)) {
      return { type: 'pokemon_type', value: lower };
    }

    // Regions
    const regions = ['kanto', 'johto', 'hoenn', 'sinnoh', 'unova', 'kalos', 'alola', 'galar', 'paldea'];
    if (regions.includes(lower)) {
      return { type: 'region', value: lower };
    }

    // Generations - Parse "Gen 1", "Gen 2", etc.
    if (lower.startsWith('gen') && lower.includes(' ')) {
      const genNumStr = lower.split(' ')[1];
      const genNum = parseInt(genNumStr);
      if (!isNaN(genNum)) {
        return { type: 'generation', value: genNumStr }; // Store as string for type compatibility
      }
    }

    // Evolution stages
    if (lower === 'basic' || lower === 'final') {
      return { type: 'evolution_stage', value: lower };
    }

    // Default to physical trait for complex expressions
    return { type: 'physical_trait', value: constraintStr };
  }

  /**
   * Gets all possible Pokemon that satisfy given constraints
   * This would typically query the database, but for now returns a simplified check
   */
  static async findValidPokemon(constraints: Constraint[]): Promise<number[]> {
    // In a real implementation, this would query the database
    // For now, return empty array as this requires database integration
    return [];
  }

  /**
   * Validates if a cell placement is valid given the grid constraints
   */
  static validateCellPlacement(
    pokemon: Pokemon,
    row: number,
    col: number,
    rowConstraints: Constraint[],
    colConstraints: Constraint[]
  ): boolean {
    const rowConstraint = rowConstraints[row];
    const colConstraint = colConstraints[col];
    
    return this.validateConstraint(pokemon, rowConstraint) &&
           this.validateConstraint(pokemon, colConstraint);
  }

  /**
   * Checks if a constraint combination is possible (has at least one valid Pokemon)
   */
  static async isConstraintCombinationValid(constraints: Constraint[]): Promise<boolean> {
    // This would check the database for any Pokemon matching all constraints
    // For now, return true as a placeholder
    return true;
  }
}