/**
 * AuthModal Component Tests
 * 
 * Tests authentication modal functionality including:
 * - Sign in/up form rendering
 * - Password reset functionality
 * - Form validation
 * - Error handling
 * - Success states
 * - Form navigation
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthModal from '@/components/AuthModal';
import { useAuth } from '@/components/AuthProvider';

// Mock the useAuth hook
jest.mock('@/components/AuthProvider', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

describe('AuthModal', () => {
  const mockSignIn = jest.fn();
  const mockSignUp = jest.fn();
  const mockResetPassword = jest.fn();
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      signIn: mockSignIn,
      signUp: mockSignUp,
      signOut: jest.fn(),
      resetPassword: mockResetPassword,
      updatePassword: jest.fn(),
      resendEmailVerification: jest.fn(),
    });
  });

  describe('Modal Visibility', () => {
    it('should not render when isOpen is false', () => {
      render(<AuthModal isOpen={false} onClose={mockOnClose} />);
      
      expect(screen.queryByText('Sign In')).not.toBeInTheDocument();
    });

    it('should render when isOpen is true', () => {
      render(<AuthModal isOpen={true} onClose={mockOnClose} />);
      
      expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
    });

    it('should call onClose when close button is clicked', async () => {
      const user = userEvent.setup();
      render(<AuthModal isOpen={true} onClose={mockOnClose} />);
      
      const closeButton = screen.getByText('✕');
      await user.click(closeButton);
      
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  describe('Sign In Form', () => {
    beforeEach(() => {
      render(<AuthModal isOpen={true} onClose={mockOnClose} />);
    });

    it('should render sign in form by default', () => {
      expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
      expect(screen.getByLabelText('Email')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    });

    it('should handle successful sign in', async () => {
      const user = userEvent.setup();
      mockSignIn.mockResolvedValue({ data: {}, error: null });

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(signInButton);

      expect(mockSignIn).toHaveBeenCalledWith('test@example.com', 'password123');
      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should handle sign in errors', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Invalid credentials';
      mockSignIn.mockResolvedValue({ data: null, error: { message: errorMessage } });

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'wrongpassword');
      await user.click(signInButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it('should show loading state during sign in', async () => {
      const user = userEvent.setup();
      let resolveSignIn: (value: any) => void;
      const signInPromise = new Promise(resolve => { resolveSignIn = resolve; });
      mockSignIn.mockReturnValue(signInPromise);

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(signInButton);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
      expect(signInButton).toBeDisabled();

      resolveSignIn!({ data: {}, error: null });
    });

    it('should require email and password fields', async () => {
      const user = userEvent.setup();
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.click(signInButton);

      expect(mockSignIn).not.toHaveBeenCalled();
    });
  });

  describe('Sign Up Form', () => {
    beforeEach(async () => {
      const user = userEvent.setup();
      render(<AuthModal isOpen={true} onClose={mockOnClose} />);
      
      // Switch to sign up mode
      const switchButton = screen.getByText("Don't have an account? Sign up");
      await user.click(switchButton);
    });

    it('should render sign up form', () => {
      expect(screen.getByRole('heading', { name: 'Sign Up' })).toBeInTheDocument();
      expect(screen.getByLabelText('Email')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign Up' })).toBeInTheDocument();
    });

    it('should handle successful sign up', async () => {
      const user = userEvent.setup();
      mockSignUp.mockResolvedValue({ data: {}, error: null });

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm Password');
      const signUpButton = screen.getByRole('button', { name: 'Sign Up' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'password123');
      await user.click(signUpButton);

      expect(mockSignUp).toHaveBeenCalledWith('test@example.com', 'password123');
      
      await waitFor(() => {
        expect(screen.getByText('Account created! Please check your email to verify your account.')).toBeInTheDocument();
      });
    });

    it('should validate password confirmation', async () => {
      const user = userEvent.setup();

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm Password');
      const signUpButton = screen.getByRole('button', { name: 'Sign Up' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'differentpassword');
      await user.click(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
      });
      expect(mockSignUp).not.toHaveBeenCalled();
    });

    it('should validate password length', async () => {
      const user = userEvent.setup();

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm Password');
      const signUpButton = screen.getByRole('button', { name: 'Sign Up' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, '123');
      await user.type(confirmPasswordInput, '123');
      await user.click(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument();
      });
      expect(mockSignUp).not.toHaveBeenCalled();
    });

    it('should handle sign up errors', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Email already exists';
      mockSignUp.mockResolvedValue({ data: null, error: { message: errorMessage } });

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm Password');
      const signUpButton = screen.getByRole('button', { name: 'Sign Up' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'password123');
      await user.click(signUpButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });
  });

  describe('Password Reset Form', () => {
    beforeEach(async () => {
      const user = userEvent.setup();
      render(<AuthModal isOpen={true} onClose={mockOnClose} />);
      
      // Switch to password reset mode
      const resetButton = screen.getByText('Forgot your password?');
      await user.click(resetButton);
    });

    it('should render password reset form', () => {
      expect(screen.getByText('Reset Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Email')).toBeInTheDocument();
      expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Send Reset Email' })).toBeInTheDocument();
    });

    it('should handle successful password reset', async () => {
      const user = userEvent.setup();
      mockResetPassword.mockResolvedValue({ data: {}, error: null });

      const emailInput = screen.getByLabelText('Email');
      const resetButton = screen.getByRole('button', { name: 'Send Reset Email' });

      await user.type(emailInput, 'test@example.com');
      await user.click(resetButton);

      expect(mockResetPassword).toHaveBeenCalledWith('test@example.com');
      
      await waitFor(() => {
        expect(screen.getByText('Password reset email sent! Check your inbox.')).toBeInTheDocument();
      });
    });

    it('should handle password reset errors', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Email not found';
      mockResetPassword.mockResolvedValue({ data: null, error: { message: errorMessage } });

      const emailInput = screen.getByLabelText('Email');
      const resetButton = screen.getByRole('button', { name: 'Send Reset Email' });

      await user.type(emailInput, 'test@example.com');
      await user.click(resetButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    it('should allow navigation back to sign in', async () => {
      const user = userEvent.setup();
      
      const backButton = screen.getByText('Back to Sign In');
      await user.click(backButton);

      expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });
  });

  describe('Form Navigation', () => {
    beforeEach(() => {
      render(<AuthModal isOpen={true} onClose={mockOnClose} />);
    });

    it('should switch between sign in and sign up', async () => {
      const user = userEvent.setup();
      
      // Start with sign in
      expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
      
      // Switch to sign up
      const switchToSignUpButton = screen.getByText("Don't have an account? Sign up");
      await user.click(switchToSignUpButton);
      
      expect(screen.getByRole('heading', { name: 'Sign Up' })).toBeInTheDocument();
      expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument();
      
      // Switch back to sign in
      const switchToSignInButton = screen.getByText('Already have an account? Sign in');
      await user.click(switchToSignInButton);
      
      expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
      expect(screen.queryByLabelText('Confirm Password')).not.toBeInTheDocument();
    });

    it('should clear errors when switching forms', async () => {
      const user = userEvent.setup();
      mockSignIn.mockResolvedValue({ data: null, error: { message: 'Test error' } });

      // Trigger an error in sign in
      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password');
      await user.click(signInButton);

      await waitFor(() => {
        expect(screen.getByText('Test error')).toBeInTheDocument();
      });

      // Switch to sign up
      const switchButton = screen.getByText("Don't have an account? Sign up");
      await user.click(switchButton);

      // Error should be cleared
      expect(screen.queryByText('Test error')).not.toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      render(<AuthModal isOpen={true} onClose={mockOnClose} />);
    });

    it('should handle unexpected errors', async () => {
      const user = userEvent.setup();
      mockSignIn.mockRejectedValue(new Error('Network error'));

      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(signInButton);

      await waitFor(() => {
        expect(screen.getByText('An unexpected error occurred')).toBeInTheDocument();
      });
    });

    it('should clear error messages when form is resubmitted', async () => {
      const user = userEvent.setup();
      
      // First submission with error
      mockSignIn.mockResolvedValueOnce({ data: null, error: { message: 'First error' } });
      
      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'wrongpassword');
      await user.click(signInButton);

      await waitFor(() => {
        expect(screen.getByText('First error')).toBeInTheDocument();
      });

      // Second submission (successful)
      mockSignIn.mockResolvedValueOnce({ data: {}, error: null });
      
      await user.clear(passwordInput);
      await user.type(passwordInput, 'correctpassword');
      await user.click(signInButton);

      // Error should be cleared during submission
      expect(screen.queryByText('First error')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    beforeEach(() => {
      render(<AuthModal isOpen={true} onClose={mockOnClose} />);
    });

    it('should have proper form labels', () => {
      expect(screen.getByLabelText('Email')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });

    it('should have required attributes on inputs', () => {
      const emailInput = screen.getByLabelText('Email');
      const passwordInput = screen.getByLabelText('Password');

      expect(emailInput).toHaveAttribute('required');
      expect(passwordInput).toHaveAttribute('required');
      expect(emailInput).toHaveAttribute('type', 'email');
      expect(passwordInput).toHaveAttribute('type', 'password');
    });

    it('should have proper button types', () => {
      const submitButton = screen.getByRole('button', { name: 'Sign In' });
      expect(submitButton).toHaveAttribute('type', 'submit');
    });
  });
});
