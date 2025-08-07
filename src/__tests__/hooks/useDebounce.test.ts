import { renderHook, act } from '@testing-library/react'
import { useDebounceCallback, useDebounceValue } from '@/hooks/useDebounce'

describe('useDebounceCallback', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should debounce function calls', () => {
    const mockCallback = jest.fn()
    const { result } = renderHook(() => 
      useDebounceCallback(mockCallback, 500)
    )

    // Call the debounced function multiple times
    act(() => {
      result.current('arg1')
      result.current('arg2')
      result.current('arg3')
    })

    // Callback should not be called yet
    expect(mockCallback).not.toHaveBeenCalled()

    // Fast-forward time
    act(() => {
      jest.advanceTimersByTime(500)
    })

    // Callback should be called once with the last arguments
    expect(mockCallback).toHaveBeenCalledTimes(1)
    expect(mockCallback).toHaveBeenCalledWith('arg3')
  })

  it('should reset timer on new calls', () => {
    const mockCallback = jest.fn()
    const { result } = renderHook(() => 
      useDebounceCallback(mockCallback, 500)
    )

    act(() => {
      result.current('arg1')
    })

    // Advance time partially
    act(() => {
      jest.advanceTimersByTime(300)
    })

    // Call again, should reset timer
    act(() => {
      result.current('arg2')
    })

    // Advance remaining original time
    act(() => {
      jest.advanceTimersByTime(200)
    })

    // Callback should not be called yet
    expect(mockCallback).not.toHaveBeenCalled()

    // Advance full delay
    act(() => {
      jest.advanceTimersByTime(300)
    })

    // Now it should be called
    expect(mockCallback).toHaveBeenCalledWith('arg2')
  })

  it('should cleanup timeout on unmount', () => {
    const mockCallback = jest.fn()
    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout')
    
    const { result, unmount } = renderHook(() => 
      useDebounceCallback(mockCallback, 500)
    )

    act(() => {
      result.current('test')
    })

    unmount()

    expect(clearTimeoutSpy).toHaveBeenCalled()
  })

  it('should update callback reference', () => {
    const mockCallback1 = jest.fn()
    const mockCallback2 = jest.fn()
    
    const { result, rerender } = renderHook(
      ({ callback }) => useDebounceCallback(callback, 500),
      { initialProps: { callback: mockCallback1 } }
    )

    act(() => {
      result.current('test')
    })

    // Update callback
    rerender({ callback: mockCallback2 })

    act(() => {
      jest.advanceTimersByTime(500)
    })

    expect(mockCallback1).not.toHaveBeenCalled()
    expect(mockCallback2).toHaveBeenCalledWith('test')
  })
})

describe('useDebounceValue', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should debounce value changes', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounceValue(value, 500),
      { initialProps: { value: 'initial' } }
    )

    expect(result.current).toBe('initial')

    // Update value multiple times
    rerender({ value: 'update1' })
    rerender({ value: 'update2' })
    rerender({ value: 'final' })

    // Value should still be initial
    expect(result.current).toBe('initial')

    // Fast-forward time
    act(() => {
      jest.advanceTimersByTime(500)
    })

    // Value should be updated to the final value
    expect(result.current).toBe('final')
  })

  it('should reset timer on new value changes', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounceValue(value, 500),
      { initialProps: { value: 'initial' } }
    )

    rerender({ value: 'update1' })

    act(() => {
      jest.advanceTimersByTime(300)
    })

    rerender({ value: 'update2' })

    act(() => {
      jest.advanceTimersByTime(300)
    })

    // Should still be initial value
    expect(result.current).toBe('initial')

    act(() => {
      jest.advanceTimersByTime(200)
    })

    // Now should be updated
    expect(result.current).toBe('update2')
  })

  it('should handle same value updates', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounceValue(value, 500),
      { initialProps: { value: 'test' } }
    )

    rerender({ value: 'test' }) // Same value

    act(() => {
      jest.advanceTimersByTime(500)
    })

    expect(result.current).toBe('test')
  })
})

