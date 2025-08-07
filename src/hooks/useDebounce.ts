import { useRef, useEffect, useCallback, useState } from 'react';

/**
 * Custom hook for debouncing function calls
 * @param callback The function to debounce
 * @param delay Delay in milliseconds before calling the function
 * @returns Debounced version of the callback function
 */
export function useDebounceCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  // Keep callback reference up to date
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current && typeof clearTimeout !== 'undefined') {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = undefined;
      }
    };
  }, []);

  return useCallback((...args: Parameters<T>) => {
    // Clear existing timeout
    if (timeoutRef.current && typeof clearTimeout !== 'undefined') {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    if (typeof setTimeout !== 'undefined') {
      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, delay);
    }
  }, [delay]);
}

/**
 * Custom hook for debouncing a value
 * @param value The value to debounce
 * @param delay Delay in milliseconds before updating the debounced value
 * @returns Debounced value
 */
export function useDebounceValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    if (typeof setTimeout === 'undefined') return;
    
    const timeoutId = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      if (typeof clearTimeout !== 'undefined') {
        clearTimeout(timeoutId);
      }
    };
  }, [value, delay]);

  return debouncedValue;
}
