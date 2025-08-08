/**
 * Descriptions for different constraint types in Pokedoku
 */

export interface ConstraintDescription {
  [key: string]: string;
}

export const CONSTRAINT_DESCRIPTIONS: ConstraintDescription = {
  // Regions
  'kanto': 'The original Pokémon region from Red/Blue/Yellow, featuring the first 151 Pokémon.',
  'johto': 'The second Pokémon region from Gold/Silver/Crystal, home to legendary birds Ho-Oh and Lugia.',
  'hoenn': 'The third Pokémon region from Ruby/Sapphire/Emerald, known for its tropical climate and legendary weather trio.',
  'sinnoh': 'The fourth Pokémon region from Diamond/Pearl/Platinum, featuring Mount Coronet and legendary creation trio.',
  'unova': 'The fifth Pokémon region from Black/White, inspired by New York and featuring entirely new Pokémon initially.',
  'kalos': 'The sixth Pokémon region from X/Y, inspired by France and where Mega Evolution was discovered.',
  'alola': 'The seventh Pokémon region from Sun/Moon, featuring tropical islands and Z-Moves.',
  'galar': 'The eighth Pokémon region from Sword/Shield, inspired by the United Kingdom and featuring Dynamax.',
  'hisui': 'An ancient version of Sinnoh from Legends: Arceus, featuring historical Pokémon forms.',
  'paldea': 'The ninth Pokémon region from Scarlet/Violet, featuring an open-world design and Terastalization.',

  // Types
  'normal': 'A balanced Pokémon type with no major strengths or weaknesses, often representing everyday animals.',
  'fire': 'Pokémon with flame-based attacks, strong against Grass, Ice, Bug, and Steel types.',
  'water': 'Pokémon with aquatic abilities, strong against Fire, Ground, and Rock types.',
  'electric': 'Pokémon with electrical powers, strong against Water and Flying types.',
  'grass': 'Plant-based Pokémon, strong against Water, Ground, and Rock types.',
  'ice': 'Cold-based Pokémon, strong against Grass, Ground, Flying, and Dragon types.',
  'fighting': 'Physical combat Pokémon, strong against Normal, Rock, Steel, Ice, and Dark types.',
  'poison': 'Toxic Pokémon, strong against Grass and Fairy types.',
  'ground': 'Earth-based Pokémon, strong against Poison, Rock, Steel, Fire, and Electric types.',
  'flying': 'Airborne Pokémon, strong against Fighting, Bug, and Grass types.',
  'psychic': 'Mind-powered Pokémon, strong against Fighting and Poison types.',
  'bug': 'Insect Pokémon, strong against Grass, Psychic, and Dark types.',
  'rock': 'Stone-based Pokémon, strong against Flying, Bug, Fire, and Ice types.',
  'ghost': 'Spectral Pokémon, strong against Psychic and Ghost types, immune to Normal and Fighting.',
  'dragon': 'Powerful draconic Pokémon, strong against other Dragon types.',
  'dark': 'Sinister Pokémon, strong against Psychic and Ghost types.',
  'steel': 'Metal-based Pokémon, strong against Ice, Rock, and Fairy types, resistant to many types.',
  'fairy': 'Magical Pokémon, strong against Fighting, Dragon, and Dark types.',

  // Evolution Stages
  'basic': 'Pokémon that cannot evolve and exist as single-stage species (like Rayquaza, Ditto, Mimikyu, or Mega Diancie).',
  'first': 'Pokémon that are the first stage in an evolution line and can evolve further (like Charmander or Pichu).',
  'second': 'Pokémon that have evolved once but can still evolve again (like Charmeleon or Pikachu).',
  'final': 'Pokémon that are the final stage of their evolution line and cannot evolve further (like Charizard or Raichu).',

  // Special Categories
  'legendary': 'Extremely rare and powerful Pokémon, often central to their region\'s mythology and legends.',
  'mythical': 'Ultra-rare Pokémon typically obtained through special events, often with mysterious origins.',
  'starter': 'The first Pokémon given to new trainers at the beginning of their journey, usually Fire, Water, or Grass type.',
  'pseudo-legendary': 'Powerful non-legendary Pokémon with 600 base stat total, evolving at level 60 (like Dragonite or Garchomp).',
  'Pseudo-Legendary': 'Powerful non-legendary Pokémon with 600 base stat total, evolving at level 60 (like Dragonite or Garchomp).',
  'baby': 'Pre-evolution forms of certain Pokémon, typically smaller and obtained through breeding.',
  'fossil': 'Ancient Pokémon revived from fossils, representing prehistoric creatures.',
  'ultra-beast': 'Alien Pokémon from Ultra Space in the Alola region, with otherworldly appearances and abilities.',

  // Generations
  'generation 1': 'The original 151 Pokémon from Red/Blue/Yellow (1996), establishing the foundation of the franchise.',
  'generation 2': 'Pokémon introduced in Gold/Silver/Crystal (1999), adding 100 new species and breeding mechanics.',
  'generation 3': 'Pokémon from Ruby/Sapphire/Emerald (2002), introducing abilities and double battles.',
  'generation 4': 'Pokémon from Diamond/Pearl/Platinum (2006), adding physical/special split and online trading.',
  'generation 5': 'Pokémon from Black/White (2010), featuring 156 entirely new species and seasonal changes.',
  'generation 6': 'Pokémon from X/Y (2013), introducing Mega Evolution, Fairy type, and 3D graphics.',
  'generation 7': 'Pokémon from Sun/Moon (2016), featuring Z-Moves, Regional Variants, and Ultra Beasts.',
  'generation 8': 'Pokémon from Sword/Shield (2019), introducing Dynamax, Gigantamax, and the Wild Area.',
  'generation 9': 'Pokémon from Scarlet/Violet (2022), featuring open-world gameplay and Terastalization.',

  // Additional Mechanics
  'mega': 'Temporary evolution during battle that dramatically increases a Pokémon\'s power and may change its type or ability.',
  'gigantamax': 'A form of Dynamax from Galar that changes the Pokémon\'s appearance and gives access to special G-Max moves.',
  'regional': 'Pokémon with different forms adapted to specific regions, often with different types than their original form.',
  'two-type': 'Pokémon that have exactly two different types, combining the strengths and weaknesses of both.',
  'single-type': 'Pokémon that have only one type, with simpler but more focused type matchups.',
};

/**
 * Get description for a constraint
 */
export function getConstraintDescription(constraint: string): string {
  if (!constraint || typeof constraint !== 'string') {
    return 'No description available.';
  }
  const normalized = constraint.toLowerCase().trim();
  
  // Try exact match first
  if (CONSTRAINT_DESCRIPTIONS[normalized]) {
    return CONSTRAINT_DESCRIPTIONS[normalized];
  }
  
  // Try some common variations
  const variations: { [key: string]: string } = {
    'gen 1': 'generation 1',
    'gen 2': 'generation 2', 
    'gen 3': 'generation 3',
    'gen 4': 'generation 4',
    'gen 5': 'generation 5',
    'gen 6': 'generation 6',
    'gen 7': 'generation 7',
    'gen 8': 'generation 8',
    'gen 9': 'generation 9',
    'ultra beast': 'ultra-beast',
    'two type': 'two-type',
    'single type': 'single-type',
  };
  
  if (variations[normalized] && CONSTRAINT_DESCRIPTIONS[variations[normalized]]) {
    return CONSTRAINT_DESCRIPTIONS[variations[normalized]];
  }
  
  // Fallback for unknown constraints
  return `A Pokémon constraint: ${constraint}`;
}
