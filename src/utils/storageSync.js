// Synchronise les hooks localStorage au sein d'un même onglet.
// L'événement natif `storage` ne se déclenche que dans les AUTRES onglets :
// sans ceci, l'en-tête garde une valeur périmée après une saisie.
const EVENT = 'pea:storage';

export function notifyStorage(key) {
  try {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { key } }));
  } catch {}
}

export function subscribeStorage(key, callback) {
  const onNative = (e) => { if (e.key === key) callback(); };
  const onLocal = (e) => { if (e.detail?.key === key) callback(); };
  window.addEventListener('storage', onNative);
  window.addEventListener(EVENT, onLocal);
  return () => {
    window.removeEventListener('storage', onNative);
    window.removeEventListener(EVENT, onLocal);
  };
}
