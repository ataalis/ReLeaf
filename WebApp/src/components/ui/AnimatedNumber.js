import React, { useEffect, useRef, useState } from 'react';

// Değer değişince sayı hafifçe zıplar; artışta yanında yükselen "+1" görünür.
// İlk çizimde animasyon yoktur.
const AnimatedNumber = ({ value, className = '' }) => {
  const prev = useRef(value);
  const [bump, setBump] = useState(null);

  useEffect(() => {
    const diff = (Number(value) || 0) - (Number(prev.current) || 0);
    prev.current = value;
    if (diff !== 0) setBump({ diff, key: Date.now() });
  }, [value]);

  return (
    <span className={`relative inline-block tabular-nums ${className}`}>
      <span key={bump?.key} className={bump ? 'num-pop inline-block' : 'inline-block'}>
        {value}
      </span>
      {bump && bump.diff > 0 && (
        <span key={`d${bump.key}`} aria-hidden="true" className="num-float absolute left-full -top-1 ml-1 text-caption text-forest-600">
          +{bump.diff}
        </span>
      )}
    </span>
  );
};

export default AnimatedNumber;
