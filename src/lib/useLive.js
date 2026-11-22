// Data live (AGENTS.md bagian 7): ambil data saat layar fokus, lalu setiap POLL_MS cek /changes.
// Bila meta.seq server berubah, data diambil ulang. Polling berhenti saat layar tidak fokus atau
// aplikasi masuk ke latar belakang. React Native tidak punya EventSource, jadi tidak memakai SSE.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import * as Api from './ApiService';
import { POLL_MS } from './config';

export function useLive(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState(null);
  const seqRef = useRef(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(async () => {
    try {
      const result = await fetcherRef.current();
      setData(result.data);
      setMeta(result.meta);
      setError(null);
      setUpdatedAt(new Date());
      if (result.meta && typeof result.meta.seq === 'number') seqRef.current = result.meta.seq;
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  const poll = useCallback(async () => {
    if (seqRef.current === null) return load();
    try {
      const r = await Api.changes.since(seqRef.current);
      if (r.meta.reset || r.meta.latest_seq !== seqRef.current) await load();
      else {
        setMeta((m) => (m ? { ...m, source: r.meta.source, stale: r.meta.stale } : r.meta));
        setUpdatedAt(new Date());
      }
    } catch (e) {
      setError(e);
    }
  }, [load]);

  // Muat ulang bila parameter (filter) berubah; muatan pertama ditangani useFocusEffect.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    seqRef.current = null;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useFocusEffect(
    useCallback(() => {
      let timer = null;
      const start = () => {
        if (!timer) timer = setInterval(poll, POLL_MS);
      };
      const stop = () => {
        if (timer) clearInterval(timer);
        timer = null;
      };
      load();
      start();
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          poll();
          start();
        } else stop();
      });
      return () => {
        stop();
        sub.remove();
      };
    }, [load, poll]),
  );

  return { data, meta, error, loading, updatedAt, refresh: load };
}
