import { useCallback, useEffect, useState } from 'react';
import { TOTAL_DEPOSITED_DEFAULT } from '../data/portfolio';
import { notifyStorage, subscribeStorage } from '../utils/storageSync';

// v3 : réaligné sur le relevé BoursoBank du 30/12/2026 (4 820 €).
const STORAGE_KEY = 'pea_versements_v3';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw != null) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0) return n;
    }
  } catch {}
  return TOTAL_DEPOSITED_DEFAULT;
}

export default function useTotalDeposited() {
  const [totalDeposited, setTotal] = useState(load);

  useEffect(() => subscribeStorage(STORAGE_KEY, () => setTotal(load())), []);

  const setTotalDeposited = useCallback((value) => {
    const n = Number(value);
    const safe = Number.isFinite(n) && n >= 0 ? n : 0;
    setTotal(safe);
    try {
      localStorage.setItem(STORAGE_KEY, String(safe));
    } catch {}
    notifyStorage(STORAGE_KEY);
  }, []);

  return { totalDeposited, setTotalDeposited };
}
