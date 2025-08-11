/**
 * @jest-environment jsdom
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import EvolutionTree from '../../app/pokemon/components/EvolutionTree';

// Mock Supabase module completely to prevent any real calls
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    not: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({
      data: null,
      error: { message: 'Test error' }
    }),
    order: jest.fn().mockResolvedValue({
      data: null,
      error: { message: 'Test error' }
    })
  }))
}));

// Mock global fetch to prevent PokeAPI calls
global.fetch = jest.fn().mockResolvedValue({
  ok: false,
  json: () => Promise.resolve({})
});

const mockPokemon = {
  id: 25,
  name: 'pikachu',
  types: ['Electric'],
  generation: 1,
  region: 'Kanto',
  height: 0.4,
  weight: 6.0,
  stats: {
    hp: 35,
    attack: 55,
    defense: 40,
    special_attack: 50,
    special_defense: 50,
    speed: 90
  },
  evolution_chain_id: 10,
  evolution_stage: 'second',
  abilities: ['Static'],
  hidden_ability: 'Lightning Rod',
  sprite_url: 'pikachu.png',
  color: 'yellow',
  is_legendary: false,
  is_mythical: false,
  is_baby: false,
  is_starter: false,
  is_ultra_beast: false,
  is_fossil: false,
  base_stat_total: 320
};

describe('EvolutionTree', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
    // Silence console errors in tests
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restore console.error after each test
    jest.restoreAllMocks();
  });

  it('renders component without crashing', () => {
    const { container } = render(<EvolutionTree pokemon={mockPokemon} />);
    expect(container).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    render(<EvolutionTree pokemon={mockPokemon} />);
    // Check for loading indicator
    const loadingElement = screen.getByText(/loading/i);
    expect(loadingElement).toBeInTheDocument();
  });
});
