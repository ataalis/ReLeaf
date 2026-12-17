import React from 'react';

// Boş durumlar için küçük, kendi kendine filizlenen tohum çizimi.
// Toprak belirir, gövde uzar, yapraklar açılır, sonra fidan hafifçe sallanır.
const Sprout = ({ className = 'w-20 h-20' }) => (
  <svg viewBox="0 0 80 80" className={`sprout ${className}`} aria-hidden="true" focusable="false">
    <ellipse className="sprout-soil" cx="40" cy="68" rx="22" ry="5" fill="#B7E4C7" />
    <ellipse className="sprout-soil" cx="40" cy="67" rx="14" ry="3.5" fill="#6B4A2B" opacity="0.8" />
    <g className="sprout-plant">
      <path className="sprout-stem" d="M40 67V38" stroke="#2D6A4F" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path className="sprout-leaf sprout-leaf-l" d="M40 48C30 49 23 43 22 34C32 33 39 39 40 48Z" fill="#52B788" />
      <path className="sprout-leaf sprout-leaf-r" d="M40 42C42 32 50 27 59 28C58 38 50 43 40 42Z" fill="#74C69D" />
    </g>
  </svg>
);

export default Sprout;
