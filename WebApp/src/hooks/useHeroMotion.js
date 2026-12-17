import { useEffect } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Kapak sahnesine derinlik verir:
//  - Fare hareketiyle katmanlar farklı hızlarda kayar (--px, --py, -1..1 arası)
//  - Sayfa kaydırıldıkça gökyüzü yavaşça aşağı süzülür (--sy, piksel)
//  - Fare sahnenin üzerindeyken rüzgar gülleri hızlanır
// Değerler React durumu yerine CSS değişkeni olarak yazılır, böylece her harekette yeniden çizim olmaz.
// Hareket azaltma açıksa hiçbir şey yapmaz.
const useHeroMotion = (ref) => {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return undefined;

    let frame = 0;
    let target = { px: 0, py: 0, sy: 0 };

    const flush = () => {
      frame = 0;
      el.style.setProperty('--px', target.px.toFixed(3));
      el.style.setProperty('--py', target.py.toFixed(3));
      el.style.setProperty('--sy', target.sy.toFixed(0));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(flush);
    };

    const setRotorSpeed = (rate) => {
      el.querySelectorAll('.rotor').forEach((rotor) => {
        if (!rotor.getAnimations) return;
        rotor.getAnimations().forEach((anim) => {
          if (anim.updatePlaybackRate) anim.updatePlaybackRate(rate);
          else anim.playbackRate = rate;
        });
      });
    };

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const rect = el.getBoundingClientRect();
      target.px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      target.py = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      schedule();
    };
    const onEnter = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      setRotorSpeed(3);
    };
    const onLeave = () => {
      target.px = 0;
      target.py = 0;
      schedule();
      setRotorSpeed(1);
    };
    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0) return;
      target.sy = Math.max(0, -rect.top);
      schedule();
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
    };
  }, [ref]);
};

export default useHeroMotion;
