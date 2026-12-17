import React, { useId } from 'react';

// reLeaf sembolü: yapraklı "R" (public/favicon.svg ile aynı çizim)
const Logo = ({ className = 'w-8 h-8' }) => {
  const id = useId().replace(/:/g, '');
  const rGrad = `releaf-r-${id}`;
  const leafGrad = `releaf-leaf-${id}`;

  return (
    <svg viewBox="60 60 580 580" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={rGrad} x1="100" y1="80" x2="620" y2="610" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6cbf45" />
          <stop offset="0.4" stopColor="#2f8f3f" />
          <stop offset="1" stopColor="#0f4626" />
        </linearGradient>
        <linearGradient id={leafGrad} x1="430" y1="262" x2="75" y2="640" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#94d14b" />
          <stop offset="1" stopColor="#4ea53a" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${rGrad})`}
        d="M100 85C200 82 330 72 440 80C540 90 600 160 600 240C600 310 562 362 500 422L625 605L505 612L368 485L455 365C490 320 500 280 480 250C465 228 440 222 400 222C330 222 300 212 245 212C180 212 140 150 100 85Z"
      />
      <path
        className="logo-leaf"
        fill={`url(#${leafGrad})`}
        d="M430 262C300 270 140 330 95 460C75 520 75 590 75 640C170 598 285 522 343 425C380 362 415 312 430 262Z"
      />
      <path fill="#2b7a33" d="M80 632C120 520 180 440 275 378C205 452 150 530 98 626Z" />
    </svg>
  );
};

export default Logo;
