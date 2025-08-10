import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { jest } from '@jest/globals';
import PokemonCard from '@/app/pokemon/components/PokemonCard';
import { Pokemon } from '@/types';

const mockOnClick = jest.fn();

const mockPokemon: Pokemon = {
  id: 25,
  name: 'pikachu',
  types: ['electric'],
  generation: 1,
  region: 'kanto',
  evolution_chain_id: 10,
  evolution_stage: 'basic',
  is_legendary: false,
  is_mythical: false,
  base_stat_total: 320,
  sprite_url: 'https://example.com/pikachu.png',
  color: 'yellow',
  height: 0.4,
  weight: 6.0,
  abilities: ['Static'],
  hidden_ability: 'Lightning Rod',
  stats: {
    hp: 35,
    attack: 55,
    defense: 40,
    special_attack: 50,
    special_defense: 50,
    speed: 90
  },
  is_baby: false,
  is_starter: false,
  is_ultra_beast: false,
  is_fossil: false
};

const mockLegendaryPokemon: Pokemon = {
  ...mockPokemon,
  id: 150,
  name: 'mewtwo',
  types: ['psychic'],
  evolution_chain_id: 150,
  is_legendary: true,
  base_stat_total: 680,
  sprite_url: 'https://example.com/mewtwo.png',
  color: 'purple'
};

const mockMythicalPokemon: Pokemon = {
  ...mockPokemon,
  id: 151,
  name: 'mew',
  types: ['psychic'],
  evolution_chain_id: 151,
  is_mythical: true,
  base_stat_total: 600,
  sprite_url: 'https://example.com/mew.png',
  color: 'pink'
};

describe('PokemonCard Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Grid View', () => {
    it('renders Pokemon information correctly', () => {
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      expect(screen.getByText('#0025')).toBeInTheDocument();
      expect(screen.getByText('pikachu')).toBeInTheDocument();
      expect(screen.getByText('electric')).toBeInTheDocument();
      expect(screen.getByText('Gen 1 • kanto')).toBeInTheDocument();
      expect(screen.getByText('basic • BST: 320')).toBeInTheDocument();
    });

    it('renders Pokemon sprite with correct attributes', () => {
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      const sprite = screen.getByAltText('pikachu');
      expect(sprite).toBeInTheDocument();
      expect(sprite).toHaveAttribute('src', 'https://example.com/pikachu.png');
    });

    it('displays multiple types correctly', () => {
      const dualTypePokemon = {
        ...mockPokemon,
        types: ['grass', 'poison']
      };

      render(
        <PokemonCard
          pokemon={dualTypePokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      expect(screen.getByText('grass')).toBeInTheDocument();
      expect(screen.getByText('poison')).toBeInTheDocument();
    });

    it('shows legendary icon for legendary Pokemon', () => {
      render(
        <PokemonCard
          pokemon={mockLegendaryPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      // Check for crown icon (legendary indicator) - should be present in the DOM
      const crownIcon = document.querySelector('.lucide-crown');
      expect(crownIcon).toBeInTheDocument();
      
      // Verify the Pokemon name is displayed
      expect(screen.getByText('mewtwo')).toBeInTheDocument();
    });

    it('shows mythical icon for mythical Pokemon', () => {
      render(
        <PokemonCard
          pokemon={mockMythicalPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      // Check for sparkles icon (mythical indicator) - should be present in the DOM
      const sparklesIcon = document.querySelector('.lucide-sparkles');
      expect(sparklesIcon).toBeInTheDocument();
      
      // Verify the Pokemon name is displayed
      expect(screen.getByText('mew')).toBeInTheDocument();
    });

    it('handles click events', () => {
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      const card = screen.getByRole('button', { name: /view details for pikachu/i });
      fireEvent.click(card);
      expect(mockOnClick).toHaveBeenCalled();
    });

    it('applies correct styling for grid view', () => {
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      const card = screen.getByRole('button', { name: /view details for pikachu/i });
      expect(card).toHaveClass('cursor-pointer');
    });
  });

  describe('List View', () => {
    it('renders Pokemon information in list format', () => {
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="list"
          onClick={mockOnClick}
        />
      );

      expect(screen.getByText('#0025')).toBeInTheDocument();
      expect(screen.getByText('pikachu')).toBeInTheDocument();
      expect(screen.getByText('electric')).toBeInTheDocument();
    });

    it('displays different layout for list view', () => {
      const { container: gridContainer } = render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      const { container: listContainer } = render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="list"
          onClick={mockOnClick}
        />
      );

      // The containers should have different structure
      expect(gridContainer.innerHTML).not.toBe(listContainer.innerHTML);
    });

    it('handles click events in list view', () => {
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="list"
          onClick={mockOnClick}
        />
      );

      const card = screen.getByRole('button', { name: /view details for pikachu/i });
      fireEvent.click(card);
      expect(mockOnClick).toHaveBeenCalled();
    });
  });

  describe('Type Badge Colors', () => {
    const typeTestCases = [
      { type: 'fire', expectedColor: true },
      { type: 'water', expectedColor: true },
      { type: 'grass', expectedColor: true },
      { type: 'electric', expectedColor: true },
      { type: 'psychic', expectedColor: true }
    ];

    typeTestCases.forEach(({ type, expectedColor }) => {
      it(`applies correct color for ${type} type`, () => {
        const typedPokemon = {
          ...mockPokemon,
          types: [type]
        };

        render(
          <PokemonCard
            pokemon={typedPokemon}
            viewMode="grid"
            onClick={mockOnClick}
          />
        );

        const typeBadge = screen.getByText(type);
        expect(typeBadge).toBeInTheDocument();
        
        // The badge should have some styling applied
        expect(typeBadge.className).toBeTruthy();
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles Pokemon with no sprite gracefully', () => {
      const pokemonNoSprite = {
        ...mockPokemon,
        sprite_url: ''
      };

      render(
        <PokemonCard
          pokemon={pokemonNoSprite}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      expect(screen.getByText('pikachu')).toBeInTheDocument();
    });

    it('handles Pokemon with very long names', () => {
      const longNamePokemon = {
        ...mockPokemon,
        name: 'very-long-pokemon-name-that-might-break-layout'
      };

      render(
        <PokemonCard
          pokemon={longNamePokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      expect(screen.getByText('very-long-pokemon-name-that-might-break-layout')).toBeInTheDocument();
    });

    it('handles Pokemon with no types', () => {
      const noTypePokemon = {
        ...mockPokemon,
        types: []
      };

      render(
        <PokemonCard
          pokemon={noTypePokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      expect(screen.getByText('pikachu')).toBeInTheDocument();
    });

    it('handles Pokemon with zero base stat total', () => {
      const zeroStatPokemon = {
        ...mockPokemon,
        base_stat_total: 0
      };

      render(
        <PokemonCard
          pokemon={zeroStatPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      expect(screen.getByText('basic • BST: 0')).toBeInTheDocument();
    });

    it('handles Pokemon with missing base stat total', () => {
      const noStatPokemon = {
        ...mockPokemon,
        base_stat_total: undefined
      };

      render(
        <PokemonCard
          pokemon={noStatPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      // Should handle gracefully, possibly showing default or no BST
      expect(screen.getByText('pikachu')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper accessibility attributes', () => {
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      const card = screen.getByRole('button', { name: /view details for pikachu/i });
      expect(card).toHaveAttribute('tabIndex');
    });

    it('supports keyboard navigation', () => {
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );

      const card = screen.getByRole('button', { name: /view details for pikachu/i });
      fireEvent.keyDown(card, { key: 'Enter' });
      expect(mockOnClick).toHaveBeenCalled();
    });
  });

  describe('Performance', () => {
    it('renders quickly with typical Pokemon data', () => {
      const startTime = performance.now();
      
      render(
        <PokemonCard
          pokemon={mockPokemon}
          viewMode="grid"
          onClick={mockOnClick}
        />
      );
      
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      // Should render in less than 100ms
      expect(renderTime).toBeLessThan(100);
    });
  });
});
