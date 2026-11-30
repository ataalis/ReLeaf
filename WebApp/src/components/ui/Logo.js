import React from 'react';

// reLeaf yaprak logosu (public/favicon.svg ile aynı çizim)
const Logo = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="currentColor" />
    <path d="M18 46A26.3 26.3 0 0 1 46 18A26.3 26.3 0 0 1 18 46Z" fill="#fff" />
    <path d="M21 43L41 23" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M13 51L19 45" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

export default Logo;
