import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { jest } from '@jest/globals';
import PokemonModal from '@/app/pokemon/components/PokemonModal';
import { Pokemon } from '@/types';

const mockOnClose = jest.fn();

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
  height: 0.4, // meters (Pikachu is actually 0.4m tall)
  weight: 6, // kg (Pikachu weighs 6kg)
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
  color: 'purple',
  height: 2.0, // meters (Mewtwo is 2.0m tall)
  weight: 122, // kg (Mewtwo weighs 122kg)
  abilities: ['Pressure'],
  hidden_ability: 'Unnerve',
  stats: {
    hp: 106,
    attack: 110,
    defense: 90,
    special_attack: 154,
    special_defense: 90,
    speed: 130
  }
};

describe('PokemonModal Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Modal Rendering', () => {
    it('renders Pokemon information correctly', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      expect(screen.getByText('#0025')).toBeInTheDocument();
      expect(screen.getByText('pikachu')).toBeInTheDocument();
      expect(screen.getByText('electric')).toBeInTheDocument();
      expect(screen.getByText('Gen 1')).toBeInTheDocument();
      expect(screen.getByText('kanto')).toBeInTheDocument();
    });

    it('displays Pokemon sprite with correct attributes', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      const sprite = screen.getByAltText('pikachu');
      expect(sprite).toBeInTheDocument();
      expect(sprite).toHaveAttribute('src', 'https://example.com/pikachu.png');
    });

    it('shows legendary icon for legendary Pokemon', () => {
      render(<PokemonModal pokemon={mockLegendaryPokemon} onClose={mockOnClose} />);

      // Check for crown icon
      const crownIcon = document.querySelector('.lucide-crown');
      expect(crownIcon).toBeInTheDocument();
      expect(screen.getByText('mewtwo')).toBeInTheDocument();
    });
  });

  describe('Tab Navigation', () => {
    it('renders all three tabs', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      expect(screen.getByText('Overview')).toBeInTheDocument();
      expect(screen.getByText('Stats')).toBeInTheDocument();
      expect(screen.getByText('Puzzle Matches')).toBeInTheDocument();
    });

    it('shows overview tab content by default', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      expect(screen.getByText('Basic Info')).toBeInTheDocument();
      expect(screen.getByText('Physical Traits')).toBeInTheDocument();
      expect(screen.getByText('Abilities')).toBeInTheDocument();
    });

    it('switches to stats tab when clicked', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      fireEvent.click(screen.getByText('Stats'));

      expect(screen.getByText('Base Stat Total')).toBeInTheDocument();
      expect(screen.getByText('HP')).toBeInTheDocument();
      expect(screen.getByText('Attack')).toBeInTheDocument();
    });

    it('switches to puzzle matches tab when clicked', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      fireEvent.click(screen.getByText('Puzzle Matches'));

      expect(screen.getByText(/This Pokémon can be used in puzzles with these constraints/i)).toBeInTheDocument();
    });
  });

  describe('Pokemon Details', () => {
    it('displays formatted height and weight', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      // Height: 0.4 meters (Pikachu's real height)
      expect(screen.getByText(/0\.4m/)).toBeInTheDocument();
      // Weight: 6 kg (Pikachu's real weight)
      expect(screen.getByText(/6kg/)).toBeInTheDocument();
    });

    it('shows abilities correctly', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      expect(screen.getByText('Static')).toBeInTheDocument();
      expect(screen.getByText('Lightning Rod (Hidden)')).toBeInTheDocument();
    });

    it('does not show color when unknown', () => {
      const pokemonUnknownColor = { ...mockPokemon, color: 'unknown' };
      render(<PokemonModal pokemon={pokemonUnknownColor} onClose={mockOnClose} />);

      expect(screen.queryByText(/Color:/)).not.toBeInTheDocument();
    });

    it('shows color when available', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      expect(screen.getByText(/Color:/)).toBeInTheDocument();
      expect(screen.getByText('yellow')).toBeInTheDocument();
    });
  });

  describe('Stats Display', () => {
    it('displays base stat total', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      fireEvent.click(screen.getByText('Stats'));

      expect(screen.getByText('320')).toBeInTheDocument();
    });

    it('shows all individual stats', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      fireEvent.click(screen.getByText('Stats'));

      expect(screen.getByText('35')).toBeInTheDocument(); // HP
      expect(screen.getByText('55')).toBeInTheDocument(); // Attack
      expect(screen.getByText('40')).toBeInTheDocument(); // Defense
      expect(screen.getAllByText('50')).toHaveLength(2); // Sp. Attack & Sp. Defense (both have 50)
      expect(screen.getByText('90')).toBeInTheDocument(); // Speed
    });
  });

  describe('Constraint Matches', () => {
    it('displays constraint badges', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      fireEvent.click(screen.getByText('Puzzle Matches'));

      // Should show type constraints (there are multiple instances of 'electric')
      expect(screen.getAllByText('electric')).toHaveLength(2); // One in header, one in constraints
      expect(screen.getByText('Gen 1')).toBeInTheDocument();
      expect(screen.getByText('kanto')).toBeInTheDocument();
      expect(screen.getByText('basic')).toBeInTheDocument();
    });

    it('shows special category constraints for legendary Pokemon', () => {
      render(<PokemonModal pokemon={mockLegendaryPokemon} onClose={mockOnClose} />);

      fireEvent.click(screen.getByText('Puzzle Matches'));

      expect(screen.getByText('Legendary')).toBeInTheDocument();
    });
  });

  describe('Modal Controls', () => {
    it('calls onClose when close button is clicked', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      // Find the close button by aria-label
      const closeButton = screen.getByLabelText('Close modal');
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when escape key is pressed', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when clicking outside the modal', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      // Click on the overlay (background)
      const overlay = document.querySelector('.fixed.inset-0');
      if (overlay) {
        fireEvent.click(overlay);
      }

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('does not close when clicking inside the modal content', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      // Click on the modal content
      const modalContent = document.querySelector('.bg-white');
      if (modalContent) {
        fireEvent.click(modalContent);
      }

      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it('has proper accessibility attributes', () => {
      render(<PokemonModal pokemon={mockPokemon} onClose={mockOnClose} />);

      // Modal should have dialog role
      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
      expect(modal).toHaveAttribute('aria-modal', 'true');
      expect(modal).toHaveAttribute('aria-labelledby', 'pokemon-modal-title');
      
      // Check for modal title
      const modalTitle = screen.getByText('pikachu');
      expect(modalTitle).toHaveAttribute('id', 'pokemon-modal-title');
    });
  });
});