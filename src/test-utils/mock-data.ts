import { Pokemon } from '@/types'

// Mock Pokemon data for testing
export const mockPikachu: Pokemon = {
  id: 25,
  name: 'pikachu',
  types: ['electric'],
  generation: 1,
  region: 'kanto',
  height: 4,
  weight: 60,
  stats: {
    hp: 35,
    attack: 55,
    defense: 40,
    special_attack: 50,
    special_defense: 50,
    speed: 90,
  },
  evolution_chain_id: 10,
  evolution_stage: 'first',
  abilities: ['static', 'lightning-rod'],
  hidden_ability: 'lightning-rod',
  sprite_url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
  color: 'yellow',
  is_legendary: false,
  is_mythical: false,
}

export const mockCharizard: Pokemon = {
  id: 6,
  name: 'charizard',
  types: ['fire', 'flying'],
  generation: 1,
  region: 'kanto',
  height: 17,
  weight: 905,
  stats: {
    hp: 78,
    attack: 84,
    defense: 78,
    special_attack: 109,
    special_defense: 85,
    speed: 100,
  },
  evolution_chain_id: 2,
  evolution_stage: 'final',
  abilities: ['blaze', 'solar-power'],
  hidden_ability: 'solar-power',
  sprite_url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/6.png',
  color: 'red',
  is_legendary: false,
  is_mythical: false,
}

export const mockBlastoise: Pokemon = {
  id: 9,
  name: 'blastoise',
  types: ['water'],
  generation: 1,
  region: 'kanto',
  height: 16,
  weight: 855,
  stats: {
    hp: 79,
    attack: 83,
    defense: 100,
    special_attack: 85,
    special_defense: 105,
    speed: 78,
  },
  evolution_chain_id: 3,
  evolution_stage: 'final',
  abilities: ['torrent', 'rain-dish'],
  hidden_ability: 'rain-dish',
  sprite_url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/9.png',
  color: 'blue',
  is_legendary: false,
  is_mythical: false,
}

export const mockVenusaur: Pokemon = {
  id: 3,
  name: 'venusaur',
  types: ['grass', 'poison'],
  generation: 1,
  region: 'kanto',
  height: 20,
  weight: 1000,
  stats: {
    hp: 80,
    attack: 82,
    defense: 83,
    special_attack: 100,
    special_defense: 100,
    speed: 80,
  },
  evolution_chain_id: 1,
  evolution_stage: 'final',
  abilities: ['overgrow', 'chlorophyll'],
  hidden_ability: 'chlorophyll',
  sprite_url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/3.png',
  color: 'green',
  is_legendary: false,
  is_mythical: false,
}

export const mockMewtwo: Pokemon = {
  id: 150,
  name: 'mewtwo',
  types: ['psychic'],
  generation: 1,
  region: 'kanto',
  height: 20,
  weight: 1220,
  stats: {
    hp: 106,
    attack: 110,
    defense: 90,
    special_attack: 154,
    special_defense: 90,
    speed: 130,
  },
  evolution_chain_id: 83,
  evolution_stage: 'first',
  abilities: ['pressure', 'unnerve'],
  hidden_ability: 'unnerve',
  sprite_url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/150.png',
  color: 'purple',
  is_legendary: true,
  is_mythical: false,
}

export const mockPokemonList: Pokemon[] = [
  mockPikachu,
  mockCharizard,
  mockBlastoise,
  mockVenusaur,
  mockMewtwo,
]

// Mock SupabasePokemon data
export const mockSupabasePokemon = {
  id: 1,
  pokedex_number: 25,
  name: 'pikachu',
  display_name: 'Pikachu',
  types: ['electric'],
  generation: 1,
  region: 'kanto',
  is_legendary: false,
  is_mythical: false,
  evolves_from: 'pichu',
  evolution_stage: 'first' as const,
  sprite_url: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png',
  height: 4,
  weight: 60,
  base_stats: {
    hp: 35,
    attack: 55,
    defense: 40,
    special_attack: 50,
    special_defense: 50,
    speed: 90,
  },
  abilities: ['static', 'lightning-rod'],
  created_at: '2024-01-01T00:00:00.000Z',
  updated_at: '2024-01-01T00:00:00.000Z',
}

// Mock puzzle data
export const mockGeneratedPuzzle = {
  gridSize: '3x3' as const,
  constraints: {
    rows: ['Fire', 'Water', 'Grass'],
    columns: ['Kanto', 'Johto', 'Hoenn'],
  },
  difficulty: 'medium' as const,
}
