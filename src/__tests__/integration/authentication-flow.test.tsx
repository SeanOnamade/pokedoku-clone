/**
 * Authentication Flow Integration Tests
 * 
 * Tests the complete authentication workflow including:
 * - User registration process
 * - User login process
 * - Password reset flow
 * - Session management
 * - Auth state persistence
 * - Error scenarios
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '@/components/AuthProvider';
import AuthModal from '@/components/AuthModal';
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

// Test app component that uses authentication
function TestApp() {
  const [authModalOpen, setAuthModalOpen] = React.useState(true);
  
  return (
    <AuthProvider>
      <div>
        <h1>Test App</h1>
        <AuthModal 
          isOpen={authModalOpen} 
          onClose={() => setAuthModalOpen(false)} 
        />
      </div>
    </AuthProvider>
  );
}

describe('Authentication Flow Integration', () => {
  let mockSubscription: { unsubscribe: jest.Mock };
  let mockAuthStateCallback: (event: string, session: any) => void;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockSubscription = { unsubscribe: jest.fn() };
    
    (supabase.auth.getSession as jest.Mock).mockResolvedValue({
      data: { session: null }
    });
    
    (supabase.auth.onAuthStateChange as jest.Mock).mockImplementation((callback) => {
      mockAuthStateCallback = callback;
      return { data: { subscription: mockSubscription } };
    });
  });

  describe('Complete Registration Flow', () => {
    it('should complete user registration successfully', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      // Wait for auth provider to initialize
      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Switch to sign up
      const switchToSignUpButton = screen.getByText("Don't have an account? Sign up");
      await user.click(switchToSignUpButton);

      expect(screen.getByText('Sign Up')).toBeInTheDocument();

      // Fill out registration form
      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm Password');

      await user.type(emailInput, 'newuser@example.com');
      await user.type(passwordInput, 'securepassword123');
      await user.type(confirmPasswordInput, 'securepassword123');

      // Mock successful registration
      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: { 
          user: { id: 'new-user-id', email: 'newuser@example.com' },
          session: null // Email confirmation required
        },
        error: null
      });

      const signUpButton = screen.getByRole('button', { name: 'Sign Up' });
      await user.click(signUpButton);

      // Should show success message
      await waitFor(() => {
        expect(screen.getByText('Account created! Please check your email to verify your account.')).toBeInTheDocument();
      });

      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: 'newuser@example.com',
        password: 'securepassword123'
      });
    });

    it('should handle registration errors gracefully', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Switch to sign up
      const switchToSignUpButton = screen.getByText("Don't have an account? Sign up");
      await user.click(switchToSignUpButton);

      // Fill out form with existing email
      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm Password');

      await user.type(emailInput, 'existing@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'password123');

      // Mock registration error
      (supabase.auth.signUp as jest.Mock).mockResolvedValue({
        data: null,
        error: { message: 'User already registered' }
      });

      const signUpButton = screen.getByRole('button', { name: 'Sign Up' });
      await user.click(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('User already registered')).toBeInTheDocument();
      });
    });
  });

  describe('Complete Login Flow', () => {
    it('should complete user login successfully and close modal', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Fill out login form
      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');

      await user.type(emailInput, 'user@example.com');
      await user.type(passwordInput, 'correctpassword');

      // Mock successful login
      const mockUser = {
        id: 'user-123',
        email: 'user@example.com',
        aud: 'authenticated',
        role: 'authenticated',
        created_at: '2023-01-01T00:00:00Z',
        user_metadata: {},
        app_metadata: {}
      };

      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { user: mockUser, session: { user: mockUser } },
        error: null
      });

      const signInButton = screen.getByRole('button', { name: 'Sign In' });
      await user.click(signInButton);

      // Should close the modal on successful login
      await waitFor(() => {
        expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
      });

      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'correctpassword'
      });
    });

    it('should handle login errors and keep modal open', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Fill out form with wrong credentials
      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');

      await user.type(emailInput, 'user@example.com');
      await user.type(passwordInput, 'wrongpassword');

      // Mock login error
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: null,
        error: { message: 'Invalid login credentials' }
      });

      const signInButton = screen.getByRole('button', { name: 'Sign In' });
      await user.click(signInButton);

      await waitFor(() => {
        expect(screen.getByText('Invalid login credentials')).toBeInTheDocument();
      });

      // Modal should still be open
      expect(screen.getByText('Sign In')).toBeInTheDocument();
    });
  });

  describe('Password Reset Flow', () => {
    it('should complete password reset request successfully', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Go to password reset
      const forgotPasswordButton = screen.getByText('Forgot your password?');
      await user.click(forgotPasswordButton);

      expect(screen.getByText('Reset Password')).toBeInTheDocument();

      // Fill out reset form
      const emailInput = screen.getByLabelText('Email');
      await user.type(emailInput, 'user@example.com');

      // Mock successful reset request
      (supabase.auth.resetPasswordForEmail as jest.Mock).mockResolvedValue({
        data: {},
        error: null
      });

      const resetButton = screen.getByRole('button', { name: 'Send Reset Email' });
      await user.click(resetButton);

      await waitFor(() => {
        expect(screen.getByText('Password reset email sent! Check your inbox.')).toBeInTheDocument();
      });

      expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
        'user@example.com',
        { redirectTo: 'http://localhost/reset-password' }
      );
    });

    it('should handle password reset errors', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Go to password reset
      const forgotPasswordButton = screen.getByText('Forgot your password?');
      await user.click(forgotPasswordButton);

      const emailInput = screen.getByLabelText('Email');
      await user.type(emailInput, 'nonexistent@example.com');

      // Mock reset error
      (supabase.auth.resetPasswordForEmail as jest.Mock).mockResolvedValue({
        data: null,
        error: { message: 'Email not found' }
      });

      const resetButton = screen.getByRole('button', { name: 'Send Reset Email' });
      await user.click(resetButton);

      await waitFor(() => {
        expect(screen.getByText('Email not found')).toBeInTheDocument();
      });
    });

    it('should allow navigation back to sign in from reset form', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Go to password reset
      const forgotPasswordButton = screen.getByText('Forgot your password?');
      await user.click(forgotPasswordButton);

      expect(screen.getByText('Reset Password')).toBeInTheDocument();

      // Navigate back
      const backButton = screen.getByText('Back to Sign In');
      await user.click(backButton);

      expect(screen.getByText('Sign In')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });
  });

  describe('Auth State Management', () => {
    it('should respond to auth state changes from Supabase', async () => {
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Simulate user login via auth state change
      const mockUser = {
        id: 'user-456',
        email: 'statechange@example.com',
        aud: 'authenticated',
        role: 'authenticated',
        created_at: '2023-01-01T00:00:00Z',
        user_metadata: {},
        app_metadata: {}
      };

      // Trigger auth state change
      mockAuthStateCallback('SIGNED_IN', { user: mockUser });

      // Modal should close as user is now authenticated
      await waitFor(() => {
        expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
      });
    });

    it('should handle sign out auth state changes', async () => {
      // Start with authenticated user
      const mockUser = {
        id: 'user-789',
        email: 'signout@example.com',
        aud: 'authenticated',
        role: 'authenticated',
        created_at: '2023-01-01T00:00:00Z',
        user_metadata: {},
        app_metadata: {}
      };

      (supabase.auth.getSession as jest.Mock).mockResolvedValue({
        data: { session: { user: mockUser } }
      });

      render(<TestApp />);

      // Wait for initial session to load
      await waitFor(() => {
        expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
      });

      // Simulate sign out
      mockAuthStateCallback('SIGNED_OUT', null);

      // Auth modal should appear again
      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });
    });
  });

  describe('Form Validation Integration', () => {
    it('should prevent submission with invalid data across forms', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Test sign up validation
      const switchToSignUpButton = screen.getByText("Don't have an account? Sign up");
      await user.click(switchToSignUpButton);

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm Password');

      // Test password mismatch
      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'differentpassword');

      const signUpButton = screen.getByRole('button', { name: 'Sign Up' });
      await user.click(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
      });

      expect(supabase.auth.signUp).not.toHaveBeenCalled();

      // Test short password
      await user.clear(passwordInput);
      await user.clear(confirmPasswordInput);
      await user.type(passwordInput, '123');
      await user.type(confirmPasswordInput, '123');
      await user.click(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument();
      });

      expect(supabase.auth.signUp).not.toHaveBeenCalled();
    });
  });

  describe('Loading States', () => {
    it('should show loading states during authentication operations', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Set up delayed response
      let resolveSignIn: (value: any) => void;
      const signInPromise = new Promise(resolve => { resolveSignIn = resolve; });
      (supabase.auth.signInWithPassword as jest.Mock).mockReturnValue(signInPromise);

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(signInButton);

      // Should show loading state
      expect(screen.getByText('Loading...')).toBeInTheDocument();
      expect(signInButton).toBeDisabled();

      // Resolve the promise
      resolveSignIn!({ data: {}, error: null });

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });
    });
  });

  describe('Error Recovery', () => {
    it('should clear errors when switching between forms', async () => {
      const user = userEvent.setup();
      render(<TestApp />);

      await waitFor(() => {
        expect(screen.getByText('Sign In')).toBeInTheDocument();
      });

      // Trigger error in sign in
      (supabase.auth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: null,
        error: { message: 'Sign in error' }
      });

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'wrongpassword');
      await user.click(signInButton);

      await waitFor(() => {
        expect(screen.getByText('Sign in error')).toBeInTheDocument();
      });

      // Switch to sign up
      const switchToSignUpButton = screen.getByText("Don't have an account? Sign up");
      await user.click(switchToSignUpButton);

      // Error should be cleared
      expect(screen.queryByText('Sign in error')).not.toBeInTheDocument();

      // Switch to password reset
      const switchBackButton = screen.getByText('Already have an account? Sign in');
      await user.click(switchBackButton);

      const forgotPasswordButton = screen.getByText('Forgot your password?');
      await user.click(forgotPasswordButton);

      // Error should still be cleared
      expect(screen.queryByText('Sign in error')).not.toBeInTheDocument();
    });
  });
});
