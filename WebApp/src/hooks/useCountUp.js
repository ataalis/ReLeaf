import { useEffect, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Sayıyı 0'dan hedefe yumuşakça sayar. Hareket azaltma açıksa doğrudan hedefi döndürür.
const useCountUp = (target, { duration = 900, enabled = true } = {}) => {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    const end = Number(target) || 0;
    if (end === 0 || prefersReducedMotion()) {
      setValue(end);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(end * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, enabled]);

  return value;
};

export default useCountUp;
