import { useCallback, useEffect, useState } from 'react';
import { notifyStorage, subscribeStorage } from '../utils/storageSync';

// Journal des opérations RÉELLES saisies à partir de 2027 (versements et
// achats). Séparé du plan : le plan est calculé, le journal est constaté.
const STORAGE_KEY = 'pea_investment_log_v1';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {}
  notifyStorage(STORAGE_KEY);
}

/**
 * Entrée : { id, month: 'YYYY-MM', date: 'YYYY-MM-DD', deposit,
 *            orders: [{ etfId, shares, price, fee }] }
 */
export default function useInvestmentLog() {
  const [entries, setEntries] = useState(load);

  useEffect(() => subscribeStorage(STORAGE_KEY, () => setEntries(load())), []);

  const addEntry = useCallback((entry) => {
    const withId = { ...entry, id: entry.id || `${entry.month}-${Date.now()}` };
    const next = [...load(), withId].sort((a, b) => a.date.localeCompare(b.date));
    setEntries(next);
    save(next);
    return withId;
  }, []);

  const removeEntry = useCallback((id) => {
    const next = load().filter((e) => e.id !== id);
    setEntries(next);
    save(next);
  }, []);

  return { entries, addEntry, removeEntry };
}

export function entryInvested(entry) {
  return (entry.orders || []).reduce((s, o) => s + o.shares * o.price + (o.fee || 0), 0);
}
