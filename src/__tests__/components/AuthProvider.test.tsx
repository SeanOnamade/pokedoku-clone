/**
 * AuthProvider Component Tests
 * 
 * Tests authentication context functionality including:
 * - Initial session loading
 * - Sign in/up functionality
 * - Session management
 * - Auth state changes
 * - Error handling
 */

import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/components/AuthProvider';
import { supabase } from '@/lib/supabase';

// Mock Supabase
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      updateUser: jest.fn(),
      resend: jest.fn(),
    },
  },
}));

// Note: window.location.origin will be 'http://localhost' in test environment

// Test component that uses the auth context
function TestComponent() {
  const { user, loading, signIn, signUp, signOut, resetPassword, updatePassword, resendEmailVerification } = useAuth();
  
  return (
    <div>
      <div data-testid="loading">{loading ? 'loading' : 'not-loading'}</div>
      <div data-testid="user">{user ? user.email : 'no-user'}</div>
      <button onClick={() => signIn('test@example.com', 'password')}>Sign In</button>
      <button onClick={() => signUp('test@example.com', 'password')}>Sign Up</button>
      <button onClick={() => signOut()}>Sign Out</button>
      <button onClick={() => resetPassword('test@example.com')}>Reset Password</button>
      <button onClick={() => updatePassword('newpassword')}>Update Password</button>
      <button onClick={() => resendEmailVerification()}>Resend Verification</button>
    </div>
  );
}

describe('AuthProvider', () => {
  let mockSubscription: { unsubscribe: jest.Mock };
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default mocks
    mockSubscription = { unsubscribe: jest.fn() };
    
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: null }
    });
    
    (supabase.auth.onAuthStateChange as jest.Mock).mockReturnValue({
      data: { subscription: mockSubscription }
    });
  });

  describe('Initial Session Loading', () => {
    it('should start with loading state', () => {
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
      
      expect(screen.getByTestId('loading')).toHaveTextContent('loading');
      expect(screen.getByTestId('user')).toHaveTextContent('no-user');
    });

    it('should load initial session and set user', async () => {
      const mockUser = { 
        id: '123', 
        email: 'test@example.com',
        aud: 'authenticated',
        role: 'authenticated',
        created_at: '2023-01-01T00:00:00Z',
        user_metadata: {},
        app_metadata: {}
      };
      
      (supabase.auth.getSession as jest.Mock).mockResolvedValue({
        data: { session: { user: mockUser } }
      });

      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
        expect(screen.getByTestId('user')).toHaveTextContent('test@example.com');
      });
    });

    it('should handle session loading without user', async () => {
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
        expect(screen.getByTestId('user')).toHaveTextContent('no-user');
      });
    });
  });

  describe('Authentication Functions', () => {
    beforeEach(async () => {
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );
      
      // Wait for initial loading to complete
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });
    });

    it('should handle sign in successfully', async () => {
      const mockUser = { id: '123', email: 'test@example.com' };
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      const signInButton = screen.getByText('Sign In');
      
      await act(async () => {
        signInButton.click();
      });

      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password'
      });
    });

    it('should handle sign in errors', async () => {
      const mockError = { message: 'Invalid credentials' };
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: null,
        error: mockError
      });

      const signInButton = screen.getByText('Sign In');
      
      await act(async () => {
        signInButton.click();
      });

      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password'
      });
    });

    it('should handle sign up successfully', async () => {
      const mockUser = { id: '123', email: 'test@example.com' };
      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: { user: mockUser },
        error: null
      });

      const signUpButton = screen.getByText('Sign Up');
      
      await act(async () => {
        signUpButton.click();
      });

      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password'
      });
    });

    it('should handle sign up errors', async () => {
      const mockError = { message: 'Email already exists' };
      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: null,
        error: mockError
      });

      const signUpButton = screen.getByText('Sign Up');
      
      await act(async () => {
        signUpButton.click();
      });

      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password'
      });
    });

    it('should handle sign out', async () => {
      (supabase.auth.signOut as jest.Mock).mockResolvedValue({});

      const signOutButton = screen.getByText('Sign Out');
      
      await act(async () => {
        signOutButton.click();
      });

      expect(supabase.auth.signOut).toHaveBeenCalled();
    });

    it('should handle password reset', async () => {
      (supabase.auth.resetPasswordForEmail as jest.Mock).mockResolvedValue({
        data: {},
        error: null
      });

      const resetButton = screen.getByText('Reset Password');
      
      await act(async () => {
        resetButton.click();
      });

      expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
        'test@example.com',
        { redirectTo: 'http://localhost/reset-password' }
      );
    });

    it('should handle password update', async () => {
      (supabase.auth.updateUser as jest.Mock).mockResolvedValue({
        data: {},
        error: null
      });

      const updateButton = screen.getByText('Update Password');
      
      await act(async () => {
        updateButton.click();
      });

      expect(supabase.auth.updateUser).toHaveBeenCalledWith({
        password: 'newpassword'
      });
    });

    it('should handle email verification resend with user', async () => {
      // Set up a mock user first
      const mockUser = { 
        id: '123', 
        email: 'test@example.com',
        aud: 'authenticated',
        role: 'authenticated',
        created_at: '2023-01-01T00:00:00Z',
        user_metadata: {},
        app_metadata: {}
      };
      
      // Mock the auth state change to simulate user login
      const mockCallback = (supabase.auth.onAuthStateChange as jest.Mock).mock.calls[0][0];
      act(() => {
        mockCallback('SIGNED_IN', { user: mockUser });
      });

      (supabase.auth.resend as jest.Mock).mockResolvedValue({
        data: {},
        error: null
      });

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('test@example.com');
      });

      const resendButton = screen.getByText('Resend Verification');
      
      await act(async () => {
        resendButton.click();
      });

      expect(supabase.auth.resend).toHaveBeenCalledWith({
        type: 'signup',
        email: 'test@example.com'
      });
    });

    it('should handle email verification resend without user', async () => {
      const resendButton = screen.getByText('Resend Verification');
      
      await act(async () => {
        resendButton.click();
      });

      expect(supabase.auth.resend).not.toHaveBeenCalled();
    });
  });

  describe('Auth State Changes', () => {
    it('should update user state on auth changes', async () => {
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );

      // Wait for initial loading
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
      });

      // Simulate auth state change
      const mockUser = { 
        id: '123', 
        email: 'test@example.com',
        aud: 'authenticated',
        role: 'authenticated',
        created_at: '2023-01-01T00:00:00Z',
        user_metadata: {},
        app_metadata: {}
      };
      
      const mockCallback = (supabase.auth.onAuthStateChange as jest.Mock).mock.calls[0][0];
      
      act(() => {
        mockCallback('SIGNED_IN', { user: mockUser });
      });

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('test@example.com');
      });
    });

    it('should clear user state on sign out', async () => {
      // Start with a user
      const mockUser = { 
        id: '123', 
        email: 'test@example.com',
        aud: 'authenticated',
        role: 'authenticated',
        created_at: '2023-01-01T00:00:00Z',
        user_metadata: {},
        app_metadata: {}
      };
      
      (supabase.auth.getSession as jest.Mock).mockResolvedValue({
        data: { session: { user: mockUser } }
      });

      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('test@example.com');
      });

      // Simulate sign out
      const mockCallback = (supabase.auth.onAuthStateChange as jest.Mock).mock.calls[0][0];
      
      act(() => {
        mockCallback('SIGNED_OUT', null);
      });

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('no-user');
      });
    });
  });

  describe('Cleanup', () => {
    it('should unsubscribe from auth changes on unmount', () => {
      const { unmount } = render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      );

      unmount();

      expect(mockSubscription.unsubscribe).toHaveBeenCalled();
    });
  });

  describe('useAuth Hook Error Handling', () => {
    it('should throw error when used outside AuthProvider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      
      expect(() => {
        render(<TestComponent />);
      }).toThrow('useAuth must be used within an AuthProvider');
      
      consoleSpy.mockRestore();
    });
  });
});
