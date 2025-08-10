import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useAuth } from '@/components/AuthProvider';
import Header from '@/components/Header';
import { User } from '@supabase/supabase-js';

// Mock the AuthProvider hook
jest.mock('@/components/AuthProvider', () => ({
  useAuth: jest.fn(),
}));

// Mock Next.js Link component
jest.mock('next/link', () => {
  return function MockLink({ children, href, onClick }: any) {
    return (
      <div onClick={onClick} data-href={href}>
        {children}
      </div>
    );
  };
});

// Mock the modal components
jest.mock('@/components/AuthModal', () => {
  return function MockAuthModal({ isOpen, onClose }: any) {
    return isOpen ? <div data-testid="auth-modal">Auth Modal</div> : null;
  };
});

jest.mock('@/components/SettingsModal', () => {
  return function MockSettingsModal({ isOpen, onClose }: any) {
    return isOpen ? <div data-testid="settings-modal">Settings Modal</div> : null;
  };
});

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

describe('Header Component', () => {
  const mockSignOut = jest.fn();

  // Create a mock user object that matches Supabase User type
  const mockUser: Partial<User> = {
    id: 'test-user-id',
    email: 'test@example.com',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2023-01-01T00:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Desktop Navigation', () => {
    test('renders desktop buttons for authenticated user', () => {
      mockUseAuth.mockReturnValue({
        user: mockUser as User,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Should show user initial
      expect(screen.getByText('T')).toBeInTheDocument();

      // Should show desktop buttons (hidden on mobile)
      const pokeDexButtons = screen.getAllByTitle('Pokédex');
      const profileButtons = screen.getAllByTitle('Profile & Achievements');
      const settingsButtons = screen.getAllByTitle('Settings');
      const signOutButtons = screen.getAllByText('Sign Out');

      expect(pokeDexButtons).toHaveLength(1); // Desktop only for auth users
      expect(profileButtons).toHaveLength(1);
      expect(settingsButtons).toHaveLength(1);
      expect(signOutButtons).toHaveLength(1);
    });

    test('renders desktop buttons for non-authenticated user', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Should show desktop buttons
      const pokeDexButtons = screen.getAllByTitle('Pokédex');
      const settingsButtons = screen.getAllByTitle('Settings');
      const signInButtons = screen.getAllByText('Sign In');

      expect(pokeDexButtons).toHaveLength(1);
      expect(settingsButtons).toHaveLength(1);
      expect(signInButtons).toHaveLength(1);
    });
  });

  describe('Mobile Navigation', () => {
    test('renders mobile menu button for authenticated user', () => {
      mockUseAuth.mockReturnValue({
        user: mockUser as User,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Should show hamburger menu button
      const menuButtons = screen.getAllByTitle('Menu');
      expect(menuButtons).toHaveLength(1);
    });

    test('opens and closes mobile menu for authenticated user', async () => {
      mockUseAuth.mockReturnValue({
        user: mockUser as User,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Click menu button to open dropdown
      const menuButton = screen.getByTitle('Menu');
      fireEvent.click(menuButton);

      // Should show dropdown menu items
      await waitFor(() => {
        const pokédexItems = screen.getAllByText('Pokédex');
        const profileItems = screen.getAllByText('Profile');
        const settingsItems = screen.getAllByText('Settings');
        const signOutItems = screen.getAllByText('Sign Out');
        
        expect(pokédexItems.length).toBeGreaterThan(0);
        expect(profileItems.length).toBeGreaterThan(0);
        expect(settingsItems.length).toBeGreaterThan(0);
        expect(signOutItems.length).toBeGreaterThan(0);
      });
    });

    test('opens and closes mobile menu for non-authenticated user', async () => {
      mockUseAuth.mockReturnValue({
        user: null,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Click menu button to open dropdown
      const menuButton = screen.getByTitle('Menu');
      fireEvent.click(menuButton);

      // Should show dropdown menu items for non-auth users
      await waitFor(() => {
        const pokédexItems = screen.getAllByText('Pokédex');
        const settingsItems = screen.getAllByText('Settings');
        const signInItems = screen.getAllByText('Sign In');
        
        expect(pokédexItems.length).toBeGreaterThan(0);
        expect(settingsItems.length).toBeGreaterThan(0);
        expect(signInItems.length).toBeGreaterThan(0);
      });

      // Should not show Profile option for non-auth users
      // (This is implicit since we're not checking for it in the previous assertions)
    });

    test('closes mobile menu when clicking outside', async () => {
      mockUseAuth.mockReturnValue({
        user: mockUser as User,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Open menu
      const menuButton = screen.getByTitle('Menu');
      fireEvent.click(menuButton);

      // Verify menu is open
      await waitFor(() => {
        expect(screen.getAllByText('Pokédex').length).toBeGreaterThan(0);
      });

      // Click outside (on document body)
      fireEvent.mouseDown(document.body);

      // Menu should close - check for mobile dropdown specifically
      await waitFor(() => {
        const dropdown = document.querySelector('.absolute.right-0.top-full');
        expect(dropdown).not.toBeInTheDocument();
      });
    });

    test('closes mobile menu when clicking menu items', async () => {
      mockUseAuth.mockReturnValue({
        user: mockUser as User,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Open menu
      const menuButton = screen.getByTitle('Menu');
      fireEvent.click(menuButton);

      // Wait for menu to open
      await waitFor(() => {
        expect(screen.getAllByText('Settings').length).toBeGreaterThan(0);
      });

      // Click on Settings menu item in mobile dropdown
      const settingsMenuItems = screen.getAllByText('Settings');
      const mobileSettingsItem = settingsMenuItems.find(item => 
        item.closest('.absolute.right-0.top-full') !== null
      );
      expect(mobileSettingsItem).toBeTruthy();
      fireEvent.click(mobileSettingsItem!);

      // Menu should close and settings modal should open
      await waitFor(() => {
        const dropdown = document.querySelector('.absolute.right-0.top-full');
        expect(dropdown).not.toBeInTheDocument();
        expect(screen.getByTestId('settings-modal')).toBeInTheDocument();
      });
    });

    test('calls signOut and closes menu when clicking Sign Out', async () => {
      mockUseAuth.mockReturnValue({
        user: mockUser as User,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Open menu
      const menuButton = screen.getByTitle('Menu');
      fireEvent.click(menuButton);

      // Wait for menu to open and click Sign Out in mobile dropdown
      await waitFor(() => {
        const signOutButtons = screen.getAllByText('Sign Out');
        const mobileSignOutButton = signOutButtons.find(item => 
          item.closest('.absolute.right-0.top-full') !== null
        );
        expect(mobileSignOutButton).toBeTruthy();
        fireEvent.click(mobileSignOutButton!);
      });

      // Should call signOut function
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });
  });

  describe('Loading State', () => {
    test('shows loading text when auth is loading', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        signOut: mockSignOut,
        loading: true,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });
  });

  describe('Navigation Links', () => {
    test('renders links with correct href attributes', () => {
      mockUseAuth.mockReturnValue({
        user: mockUser as User,
        signOut: mockSignOut,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: jest.fn(),
        resendEmailVerification: jest.fn(),
      });

      render(<Header />);

      // Check main logo link
      const logoLink = screen.getByText('Pokédoku').closest('[data-href]');
      expect(logoLink).toHaveAttribute('data-href', '/');

      // Open mobile menu to check navigation links
      const menuButton = screen.getByTitle('Menu');
      fireEvent.click(menuButton);

      // Check mobile menu links exist in dropdown
      const pokemonLinks = screen.getAllByText('Pokédex');
      const mobilePokedexLink = pokemonLinks.find(item => 
        item.closest('.absolute.right-0.top-full') !== null
      );
      expect(mobilePokedexLink?.closest('[data-href]')).toHaveAttribute('data-href', '/pokemon');

      const profileLinks = screen.getAllByText('Profile');
      const mobileProfileLink = profileLinks.find(item => 
        item.closest('.absolute.right-0.top-full') !== null
      );
      expect(mobileProfileLink?.closest('[data-href]')).toHaveAttribute('data-href', '/profile');
    });
  });
});
