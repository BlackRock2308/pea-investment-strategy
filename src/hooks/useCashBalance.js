import { useCallback, useEffect, useState } from 'react';
import { CASH_DEFAULT } from '../data/portfolio';
import { notifyStorage, subscribeStorage } from '../utils/storageSync';

// v3 : réaligné sur le relevé BoursoBank du 30/12/2026 (15,03 €).
const STORAGE_KEY = 'pea_cash_balance_v3';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw != null) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0) return n;
    }
  } catch {}
  return CASH_DEFAULT;
}

export default function useCashBalance() {
  const [cashBalance, setCash] = useState(load);

  useEffect(() => subscribeStorage(STORAGE_KEY, () => setCash(load())), []);

  const setCashBalance = useCallback((value) => {
    const n = Number(value);
    const safe = Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
    setCash(safe);
    try {
      localStorage.setItem(STORAGE_KEY, String(safe));
    } catch {}
    notifyStorage(STORAGE_KEY);
  }, []);

  return { cashBalance, setCashBalance };
}
