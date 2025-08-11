import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { AuthProvider } from '@/components/AuthProvider'
import { SettingsProvider } from '@/contexts/SettingsContext'

// Mock Supabase client for tests
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      getUser: jest.fn().mockResolvedValue({ data: { user: null } }),
      onAuthStateChange: jest.fn().mockReturnValue({ 
        data: { subscription: { unsubscribe: jest.fn() } } 
      }),
      signInWithPassword: jest.fn().mockResolvedValue({ data: null, error: null }),
      signUp: jest.fn().mockResolvedValue({ data: null, error: null }),
      signOut: jest.fn().mockResolvedValue({ error: null })
    },
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: null, error: null })
        })
      }),
      insert: jest.fn().mockResolvedValue({ data: null, error: null }),
      update: jest.fn().mockResolvedValue({ data: null, error: null }),
      upsert: jest.fn().mockResolvedValue({ data: null, error: null })
    })
  },
  getAllPokemon: jest.fn().mockResolvedValue([]),
  searchPokemon: jest.fn().mockResolvedValue([]),
  isDatabasePopulated: jest.fn().mockResolvedValue(false),
  signInWithEmail: jest.fn().mockResolvedValue({ data: null, error: null }),
  signUpWithEmail: jest.fn().mockResolvedValue({ data: null, error: null }),
  signOut: jest.fn().mockResolvedValue({ error: null }),
  convertSupabasePokemonToPokemon: jest.fn().mockImplementation((pokemon) => pokemon)
}))

// Mock the fuzzy search module
jest.mock('@/lib/fuzzySearch', () => ({
  enhancedPokemonSearch: jest.fn().mockResolvedValue([])
}))

// Suppress act() warnings in tests where they don't affect functionality
const originalConsoleError = console.error
beforeAll(() => {
  console.error = (...args: any[]) => {
    const message = args[0];
    
    // Suppress React act() warnings
    if (typeof message === 'string' && message.includes('Warning: An update to')) {
      return
    }
    
    // Suppress expected error messages from tests
    if (typeof message === 'string' && (
      message.includes('Failed to generate puzzle') ||
      message.includes('Error: Failed') ||
      message.includes('Error: Generation failed')
    )) {
      return
    }
    
    // Suppress console.error calls from test error scenarios
    if (typeof message === 'string' && message.includes('console.call [as error]')) {
      return
    }
    
    originalConsoleError.call(console, ...args)
  }
})

afterAll(() => {
  console.error = originalConsoleError
})

// Mock providers for testing
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <AuthProvider>
      <SettingsProvider>
        {children}
      </SettingsProvider>
    </AuthProvider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) => render(ui, { wrapper: AllTheProviders, ...options })

// Re-export everything
export * from '@testing-library/react'

// Override render method
export { customRender as render }
