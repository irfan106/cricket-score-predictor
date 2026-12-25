import { useEffect, useState } from "react";

export function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Cricket Predictor`;
  }, [title]);
}
