import React from 'react';

// Sayfa geneli sakin dekor parçaları: hepsi sabit (hareketsiz), açık tonlu ve
// ekran okuyuculardan gizli. Renkler DESIGN.md forest skalasından.

// Basit çam: üç katlı üçgen ve gövde. x,y = gövdenin dibi, h = toplam yükseklik
const pine = (x, y, h, fill) => {
  const w = h * 0.42;
  const t = y - h;
  return (
    <g key={`${x}-${y}-${h}`} fill={fill}>
      <path d={`M${x} ${t}L${x + w * 0.38} ${t + h * 0.3}H${x - w * 0.38}Z`} />
      <path d={`M${x} ${t + h * 0.14}L${x + w * 0.46} ${t + h * 0.52}H${x - w * 0.46}Z`} />
      <path d={`M${x} ${t + h * 0.32}L${x + w * 0.5} ${t + h * 0.8}H${x - w * 0.5}Z`} />
      <rect x={x - h * 0.025} y={t + h * 0.78} width={h * 0.05} height={h * 0.22} />
    </g>
  );
};

// Durgun rüzgar gülü (dekor şeridinde, dönmez)
const turbine = (x, y, h, color) => {
  const hubY = y - h;
  const L = h * 0.42;
  const blade = `M0 0C-${L * 0.1} -${L * 0.3} -${L * 0.08} -${L * 0.62} 0 -${L}C${L * 0.05} -${L * 0.62} ${L * 0.08} -${L * 0.3} 0 0Z`;
  return (
    <g key={`t-${x}`} fill={color}>
      <path d={`M${x - h * 0.03} ${y}L${x - h * 0.012} ${hubY}H${x + h * 0.012}L${x + h * 0.03} ${y}Z`} />
      <g transform={`translate(${x} ${hubY}) rotate(${(x * 7) % 120})`}>
        <path d={blade} />
        <path d={blade} transform="rotate(120)" />
        <path d={blade} transform="rotate(240)" />
      </g>
    </g>
  );
};

// Geniş ekranlarda haritanın iki yanını dolduran tepe ve çam siluetleri.
// side="right" aynalanmış halidir.
export const SideScenery = ({ side = 'left', className = '' }) => (
  <svg
    viewBox="0 0 260 520"
    className={className}
    style={side === 'right' ? { transform: 'scaleX(-1)' } : undefined}
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      {/* Alt ve dış kenar zemine doğru kaybolsun, blok gibi kesik durmasın */}
      <linearGradient id={`side-fade-v-${side}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.7" stopColor="#fff" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`side-fade-h-${side}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.3" stopColor="#fff" />
      </linearGradient>
      <mask id={`side-mask-${side}`} maskContentUnits="userSpaceOnUse">
        <rect width="260" height="520" fill={`url(#side-fade-v-${side})`} />
      </mask>
      <mask id={`side-mask2-${side}`} maskContentUnits="userSpaceOnUse">
        <rect width="260" height="520" fill={`url(#side-fade-h-${side})`} />
      </mask>
    </defs>
    <g mask={`url(#side-mask2-${side})`}>
    <g mask={`url(#side-mask-${side})`}>
    <path d="M0 330C60 300 120 318 170 350C210 375 240 410 260 460V520H0Z" fill="#E5F0E8" />
    <path d="M0 400C50 380 110 392 160 420C200 442 235 470 260 500V520H0Z" fill="#B7E4C7" opacity="0.55" />
    {[
      [40, 330, 120],
      [86, 322, 92],
      [128, 338, 70],
      [18, 402, 86],
      [64, 410, 120],
      [112, 418, 78],
      [160, 438, 58],
      [200, 466, 44],
    ].map(([x, y, h], i) => pine(x, y, h, i < 3 ? '#B7E4C7' : '#95D5B2'))}
    {turbine(190, 330, 150, '#D5EBDD')}
    </g>
    </g>
  </svg>
);

// Hero'nun alt kenarı: düz kesim yerine yumuşak tepe kıvrımı (zemin rengiyle doldurulur)
export const HeroCurve = ({ className = '' }) => (
  <svg viewBox="0 0 1440 48" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
    <path d="M0 48V30C160 8 330 2 520 14C700 26 820 40 1000 30C1170 20 1310 6 1440 18V48Z" fill="currentColor" />
  </svg>
);

// Footer'ın üstündeki manzara şeridi: arkada açık tepeler, önde footer rengine karışan çayır
export const FooterLandscape = ({ className = '' }) => (
  <svg
    viewBox="0 0 1440 140"
    preserveAspectRatio="xMidYMax slice"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M0 70C140 40 260 52 380 70C520 92 640 44 800 46C960 48 1060 86 1200 74C1300 66 1380 48 1440 52V140H0Z" fill="#E5F0E8" />
    {turbine(330, 72, 64, '#D5EBDD')}
    {turbine(372, 76, 48, '#D5EBDD')}
    {turbine(1110, 80, 58, '#D5EBDD')}
    <path d="M0 100C120 84 240 86 360 98C500 112 600 88 760 90C920 92 1020 112 1180 106C1300 102 1380 90 1440 92V140H0Z" fill="#B7E4C7" opacity="0.6" />
    {[
      [70, 92, 40],
      [96, 96, 30],
      [520, 104, 34],
      [548, 100, 46],
      [580, 104, 30],
      [900, 96, 38],
      [1260, 100, 44],
      [1290, 104, 30],
    ].map(([x, y, h]) => pine(x, y, h, '#95D5B2'))}
    <path d="M0 124C180 112 360 116 540 124C720 132 900 118 1080 118C1240 118 1360 126 1440 122V140H0Z" fill="#FFFFFF" />
  </svg>
);
