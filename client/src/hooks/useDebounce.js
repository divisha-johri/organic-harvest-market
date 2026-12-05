import { useEffect, useState } from 'react';

/**
 * Debounces a rapidly changing value (e.g., search query) by the specified delay in ms.
 */
export function useDebounce(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
