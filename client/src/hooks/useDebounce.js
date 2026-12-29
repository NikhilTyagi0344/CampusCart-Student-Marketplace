import { useEffect, useState } from 'react';

/**
 * Delays updating a reactive value until `delayMs` after the user stops typing,
 * preventing redundant search queries on every keystroke.
 */
export default function useDebounce(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
