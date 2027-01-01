import { useEffect, useRef } from 'react';

export function useAdaptivePolling(callback: () => void, intervalMs: number) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (intervalMs <= 0) return;
    const id = setInterval(() => {
      if (!document.hidden) {
        savedCallback.current();
      }
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
}
