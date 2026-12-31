import { useEffect, useState } from 'react';

const QUERY = '(max-width: 639px)';

// Vrai sous le point de rupture « sm » de Tailwind : sert à alléger les axes des graphiques sur téléphone.
export function useIsNarrow() {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const onChange = (e) => setNarrow(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return narrow;
}
