/**
 * ResetPasswordForm Component Tests
 * 
 * Tests password reset form functionality including:
 * - Form rendering and validation
 * - Password update functionality
 * - Error handling
 * - Navigation and redirects
 * - User authentication checks
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import ResetPasswordForm from '@/components/ResetPasswordForm';
import { useAuth } from '@/components/AuthProvider';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock the useAuth hook
jest.mock('@/components/AuthProvider', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>;

describe('ResetPasswordForm', () => {
  const mockPush = jest.fn();
  const mockUpdatePassword = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
    });

    mockUseAuth.mockReturnValue({
      user: { 
        id: '123', 
        email: 'test@example.com',
        aud: 'authenticated',
        role: 'authenticated',
        created_at: '2023-01-01T00:00:00Z',
        user_metadata: {},
        app_metadata: {}
      },
      loading: false,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      resetPassword: jest.fn(),
      updatePassword: mockUpdatePassword,
      resendEmailVerification: jest.fn(),
    });
  });

  describe('User Authentication Check', () => {
    it('should redirect to home if user is not logged in', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: mockUpdatePassword,
        resendEmailVerification: jest.fn(),
      });

      render(<ResetPasswordForm />);

      expect(screen.getByText('Redirecting...')).toBeInTheDocument();
      expect(mockPush).toHaveBeenCalledWith('/');
    });

    it('should render form when user is logged in', () => {
      render(<ResetPasswordForm />);

      expect(screen.getByText('Reset Your Password')).toBeInTheDocument();
      expect(screen.getByLabelText('New Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Confirm New Password')).toBeInTheDocument();
    });
  });

  describe('Form Rendering', () => {
    beforeEach(() => {
      render(<ResetPasswordForm />);
    });

    it('should render all form elements', () => {
      expect(screen.getByText('Reset Your Password')).toBeInTheDocument();
      expect(screen.getByText('Enter your new password below')).toBeInTheDocument();
      expect(screen.getByLabelText('New Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Confirm New Password')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Update Password' })).toBeInTheDocument();
    });

    it('should have proper input attributes', () => {
      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');

      expect(newPasswordInput).toHaveAttribute('type', 'password');
      expect(newPasswordInput).toHaveAttribute('required');
      expect(newPasswordInput).toHaveAttribute('minLength', '6');

      expect(confirmPasswordInput).toHaveAttribute('type', 'password');
      expect(confirmPasswordInput).toHaveAttribute('required');
      expect(confirmPasswordInput).toHaveAttribute('minLength', '6');
    });
  });

  describe('Form Validation', () => {
    beforeEach(() => {
      render(<ResetPasswordForm />);
    });

    it('should validate password confirmation match', async () => {
      const user = userEvent.setup();

      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByRole('button', { name: 'Update Password' });

      await user.type(newPasswordInput, 'newpassword123');
      await user.type(confirmPasswordInput, 'differentpassword');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
      });

      expect(mockUpdatePassword).not.toHaveBeenCalled();
    });

    it('should validate password length', async () => {
      const user = userEvent.setup();

      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByRole('button', { name: 'Update Password' });

      await user.type(newPasswordInput, '123');
      await user.type(confirmPasswordInput, '123');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument();
      });

      expect(mockUpdatePassword).not.toHaveBeenCalled();
    });

    it('should not submit form if passwords are empty', async () => {
      const user = userEvent.setup();

      const submitButton = screen.getByRole('button', { name: 'Update Password' });
      await user.click(submitButton);

      expect(mockUpdatePassword).not.toHaveBeenCalled();
    });
  });

  describe('Password Update', () => {
    beforeEach(() => {
      render(<ResetPasswordForm />);
    });

    it('should handle successful password update', async () => {
      const user = userEvent.setup();
      mockUpdatePassword.mockResolvedValue({ data: {}, error: null });

      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByRole('button', { name: 'Update Password' });

      await user.type(newPasswordInput, 'newpassword123');
      await user.type(confirmPasswordInput, 'newpassword123');
      await user.click(submitButton);

      expect(mockUpdatePassword).toHaveBeenCalledWith('newpassword123');

      await waitFor(() => {
        expect(screen.getByText('Password updated successfully! Redirecting...')).toBeInTheDocument();
      });

      // Should redirect after 2 seconds
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/');
      }, { timeout: 3000 });
    });

    it('should handle password update errors', async () => {
      const user = userEvent.setup();
      const errorMessage = 'Password update failed';
      mockUpdatePassword.mockResolvedValue({ data: null, error: { message: errorMessage } });

      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByRole('button', { name: 'Update Password' });

      await user.type(newPasswordInput, 'newpassword123');
      await user.type(confirmPasswordInput, 'newpassword123');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });

      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should handle unexpected errors', async () => {
      const user = userEvent.setup();
      mockUpdatePassword.mockRejectedValue(new Error('Network error'));

      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByRole('button', { name: 'Update Password' });

      await user.type(newPasswordInput, 'newpassword123');
      await user.type(confirmPasswordInput, 'newpassword123');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('An unexpected error occurred')).toBeInTheDocument();
      });

      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should show loading state during password update', async () => {
      const user = userEvent.setup();
      let resolveUpdate: (value: any) => void;
      const updatePromise = new Promise(resolve => { resolveUpdate = resolve; });
      mockUpdatePassword.mockReturnValue(updatePromise);

      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByRole('button', { name: 'Update Password' });

      await user.type(newPasswordInput, 'newpassword123');
      await user.type(confirmPasswordInput, 'newpassword123');
      await user.click(submitButton);

      expect(screen.getByText('Updating...')).toBeInTheDocument();
      expect(submitButton).toBeDisabled();

      resolveUpdate!({ data: {}, error: null });
    });
  });

  describe('Error State Management', () => {
    beforeEach(() => {
      render(<ResetPasswordForm />);
    });

    it('should clear errors when form is resubmitted', async () => {
      const user = userEvent.setup();
      
      // First submission with validation error
      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByRole('button', { name: 'Update Password' });

      await user.type(newPasswordInput, 'password123');
      await user.type(confirmPasswordInput, 'differentpassword');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
      });

      // Clear and retry with matching passwords
      await user.clear(confirmPasswordInput);
      await user.type(confirmPasswordInput, 'password123');
      
      mockUpdatePassword.mockResolvedValue({ data: {}, error: null });
      await user.click(submitButton);

      // Error should be cleared
      expect(screen.queryByText('Passwords do not match')).not.toBeInTheDocument();
    });

    it('should clear success message when form is resubmitted after error', async () => {
      const user = userEvent.setup();
      
      // First submission with success
      mockUpdatePassword.mockResolvedValueOnce({ data: {}, error: null });

      const newPasswordInput = screen.getByLabelText('New Password');
      const confirmPasswordInput = screen.getByLabelText('Confirm New Password');
      const submitButton = screen.getByRole('button', { name: 'Update Password' });

      await user.type(newPasswordInput, 'password123');
      await user.type(confirmPasswordInput, 'password123');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Password updated successfully! Redirecting...')).toBeInTheDocument();
      });

      // Second submission with error
      mockUpdatePassword.mockResolvedValueOnce({ data: null, error: { message: 'Server error' } });
      
      await user.clear(newPasswordInput);
      await user.clear(confirmPasswordInput);
      await user.type(newPasswordInput, 'newpassword456');
      await user.type(confirmPasswordInput, 'newpassword456');
      await user.click(submitButton);

      // Success message should be cleared, error should show
      expect(screen.queryByText('Password updated successfully! Redirecting...')).not.toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByText('Server error')).toBeInTheDocument();
      });
    });
  });

  describe('Form Accessibility', () => {
    beforeEach(() => {
      render(<ResetPasswordForm />);
    });

    it('should have proper ARIA labels and structure', () => {
      expect(screen.getByRole('heading', { name: 'Reset Your Password' })).toBeInTheDocument();
      expect(screen.getByLabelText('New Password')).toBeInTheDocument();
      expect(screen.getByLabelText('Confirm New Password')).toBeInTheDocument();
    });

    it('should have proper form structure', () => {
      const form = screen.getByRole('form');
      expect(form).toBeInTheDocument();
      
      const submitButton = screen.getByRole('button', { name: 'Update Password' });
      expect(submitButton).toHaveAttribute('type', 'submit');
    });

    it('should have proper input placeholders', () => {
      expect(screen.getByPlaceholderText('Enter new password')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Confirm new password')).toBeInTheDocument();
    });
  });

  describe('Component Integration', () => {
    it('should work with different user states from useAuth', () => {
      // Test with loading user state
      mockUseAuth.mockReturnValue({
        user: { 
          id: '456', 
          email: 'different@example.com',
          aud: 'authenticated',
          role: 'authenticated',
          created_at: '2023-01-01T00:00:00Z',
          user_metadata: {},
          app_metadata: {}
        },
        loading: true,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: mockUpdatePassword,
        resendEmailVerification: jest.fn(),
      });

      render(<ResetPasswordForm />);

      expect(screen.getByText('Reset Your Password')).toBeInTheDocument();
    });

    it('should handle router navigation correctly', () => {
      // Test that router is properly mocked and used
      mockUseAuth.mockReturnValue({
        user: null,
        loading: false,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: jest.fn(),
        resetPassword: jest.fn(),
        updatePassword: mockUpdatePassword,
        resendEmailVerification: jest.fn(),
      });

      render(<ResetPasswordForm />);

      expect(mockPush).toHaveBeenCalledWith('/');
    });
  });
});
