import React from 'react';
import * as svgs from './svgs';

// Satır içi SVG illüstrasyon. İçerik bizim ürettiğimiz sabit SVG metni olduğu için
// dangerouslySetInnerHTML güvenli; satır içi olması CSS ile parça parça canlandırmayı sağlar.
//   name:  'heroA' | 'cardTree'
//   fit:   'cover' (kırparak doldur) | 'contain'
//   align: kırpılırken hangi kenarın görünür kalacağı (SVG preserveAspectRatio, ör. 'xMaxYMid')
const Illustration = ({ name, fit = 'cover', align = 'xMidYMid', animated = true, className = '' }) => {
  const raw = svgs[name];
  if (!raw) return null;
  const html = raw.replace('__PAR__', `${align} ${fit === 'cover' ? 'slice' : 'meet'}`);
  return (
    <div
      aria-hidden="true"
      className={`illo ${animated ? 'illo-animated' : ''} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

export default Illustration;
