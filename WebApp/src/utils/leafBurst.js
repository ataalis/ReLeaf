// Bir noktadan etrafa yaprak saçan küçük kutlama efekti (katılım, rozet vb.).
// React'e bağlı değildir: yaprakları doğrudan body'ye ekler, animasyon bitince siler.
// Hareket azaltma açıksa hiçbir şey yapmaz.

const LEAF_COLORS = ['#52B788', '#74C69D', '#95D5B2', '#2D6A4F', '#F4D58D'];
const LEAF_PATH = 'M2 14A9 9 0 0 1 14 2A9 9 0 0 1 2 14Z';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// origin: DOMRect (getBoundingClientRect) ya da { x, y } (viewport koordinatı)
const leafBurst = (origin, { count = 14, spread = 110 } = {}) => {
  if (!origin || prefersReducedMotion() || typeof document === 'undefined') return;

  const x = origin.width != null ? origin.left + origin.width / 2 : origin.x;
  const y = origin.height != null ? origin.top + origin.height / 2 : origin.y;

  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:0;height:0;pointer-events:none;z-index:9999;`;
  document.body.appendChild(layer);

  const animations = [];
  for (let i = 0; i < count; i += 1) {
    const size = 10 + Math.random() * 8;
    const leaf = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    leaf.setAttribute('viewBox', '0 0 16 16');
    leaf.setAttribute('width', size);
    leaf.setAttribute('height', size);
    leaf.style.cssText = `position:absolute;left:${-size / 2}px;top:${-size / 2}px;`;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', LEAF_PATH);
    path.setAttribute('fill', LEAF_COLORS[i % LEAF_COLORS.length]);
    leaf.appendChild(path);
    layer.appendChild(leaf);

    // Yukarı doğru bir yelpaze içinde rastgele yön, sonra yerçekimiyle hafif düşüş
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
    const dist = spread * (0.55 + Math.random() * 0.45);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const spin = (Math.random() - 0.5) * 540;

    animations.push(
      leaf.animate(
        [
          { transform: 'translate(0, 0) rotate(0deg) scale(0.4)', opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) rotate(${spin / 2}deg) scale(1)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${dx * 1.15}px, ${dy + 60}px) rotate(${spin}deg) scale(0.9)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'forwards' }
      ).finished
    );
  }

  Promise.allSettled(animations).then(() => layer.remove());
};

export default leafBurst;
