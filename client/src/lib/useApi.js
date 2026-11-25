// Loads something from the API when a component appears, and again when the path changes.
import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

export function useApi(path) {
  const [state, setState] = useState({});

  const load = useCallback(async () => {
    try {
      return { result: await api(path) };
    } catch (error) {
      return { error };
    }
  }, [path]);

  useEffect(() => {
    let isCurrent = true;
    load().then((next) => isCurrent && setState(next));
    // A slow answer for an old path must not overwrite the new one.
    return () => {
      isCurrent = false;
    };
  }, [load]);

  // If a reload fails, keep showing what we already have.
  const reload = useCallback(async () => {
    const next = await load();
    setState((current) => (next.error ? { ...current, error: next.error } : next));
  }, [load]);
  // Forgets what was loaded, for example after signing out.
  const clear = useCallback(() => setState({}), []);
  return { ...state, reload, clear };
}
