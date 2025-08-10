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

/**
 * More aggressive debouncing for search queries with optimization
 * @param callback The search function to debounce
 * @param delay Base delay in milliseconds (default: 150ms)
 * @returns Optimized debounced search function
 */
export function useSearchDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number = 150
): (...args: Parameters<T>) => void {
  const callbackRef = useRef(callback);
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const lastQueryRef = useRef<string>('');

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
    const query = args[0] as string;
    
    // Skip if query hasn't changed
    if (query === lastQueryRef.current) {
      return;
    }
    
    lastQueryRef.current = query;
    
    // Clear existing timeout
    if (timeoutRef.current && typeof clearTimeout !== 'undefined') {
      clearTimeout(timeoutRef.current);
    }
    
    // Dynamic delay: longer for very short queries to reduce noise
    const dynamicDelay = query.length <= 2 ? delay * 2 : delay;
    
    // Set new timeout
    if (typeof setTimeout !== 'undefined') {
      timeoutRef.current = setTimeout(() => {
        callbackRef.current(...args);
      }, dynamicDelay);
    }
  }, [delay]);
}
