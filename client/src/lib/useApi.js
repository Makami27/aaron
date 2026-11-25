// Loads something from the API when a component appears, and again when the path changes.
import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

export function useApi(path) {
  const [state, setState] = useState({ loading: true });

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

  const reload = useCallback(async () => setState(await load()), [load]);
  return { ...state, reload };
}
