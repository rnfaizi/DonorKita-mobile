// Muat data setiap kali layar dibuka (fokus), tanpa polling. Untuk data yang jarang berubah (profil, info perjalanan).
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

export function useFocusLoad(loader, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, meta: null, error: null });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const r = await loaderRef.current();
      setState({ loading: false, data: r ? r.data : null, meta: r ? r.meta : null, error: null });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e }));
    }
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { load(); }, deps));
  return { ...state, refresh: load };
}
