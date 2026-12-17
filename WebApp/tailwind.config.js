/** @type {import('tailwindcss').Config} */
const defaultTheme = require('tailwindcss/defaultTheme');

// Releaf tasarım tokenları. Kaynak: repo kökündeki DESIGN.md.
// Uygulama kodu rol tokenlarını (primary, ink, line...) kullanır; forest skalası
// yalnızca rolü olmayan dolgu ve vurgular içindir. Tailwind'in varsayılan
// green/gray/blue/... sınıfları kullanılmaz.
const forest = {
  50: '#F1F8F3',
  100: '#E5F0E8',
  200: '#B7E4C7',
  300: '#95D5B2',
  400: '#74C69D',
  500: '#52B788',
  600: '#40916C',
  700: '#2D6A4F',
  800: '#1B4332',
  900: '#10291E',
  950: '#081C15',
};

module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest,
        primary: {
          DEFAULT: forest[800],
          hover: forest[700],
          pressed: forest[900],
          soft: forest[100],
        },
        link: forest[700],
        canvas: '#F3F6F3',
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#EEF1EF',
          inverse: forest[950],
        },
        scrim: 'rgba(8, 28, 21, 0.55)',
        ink: {
          DEFAULT: '#1C2822',
          muted: '#5E6E66',
          subtle: '#8A9790',
        },
        line: {
          DEFAULT: '#D7E2DA',
          strong: '#B9C8BE',
        },
        success: { DEFAULT: forest[700], bg: forest[100] },
        warning: { DEFAULT: '#7A4A12', bg: '#FBEFD9', accent: '#C27C0E' },
        danger: { DEFAULT: '#A63D3D', bg: '#FDF1EF', pressed: '#8A3131' },
        info: { DEFAULT: '#1E5A63', bg: '#E3F0F2' },
        notice: '#F4EDE3',
        // Etkinlik türleri (etiket metni / zemini)
        event: {
          cleanup: '#1E5A63',
          'cleanup-bg': '#E3F0F2',
          coast: '#23466E',
          'coast-bg': '#E6EDF5',
          planting: forest[800],
          'planting-bg': forest[100],
          education: '#5B3A6B',
          'education-bg': '#F1EAF4',
          other: '#3E4A44',
          'other-bg': '#EEF1EF',
        },
        // Kirlilik yoğunluğu (ısı haritası, 5 kademe)
        pollution: {
          1: '#F6E7A1',
          2: '#F2C14E',
          3: '#E8893A',
          4: '#C8513A',
          5: '#8E2C3B',
        },
      },
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
      },
      fontSize: {
        display: ['32px', { lineHeight: '1.15', letterSpacing: '-0.5px', fontWeight: '700' }],
        'title-lg': ['28px', { lineHeight: '1.2', letterSpacing: '-0.3px', fontWeight: '700' }],
        'title-md': ['20px', { lineHeight: '1.3', fontWeight: '600' }],
        'title-sm': ['16px', { lineHeight: '1.35', fontWeight: '600' }],
        body: ['15px', { lineHeight: '1.45' }],
        'body-sm': ['13px', { lineHeight: '1.4' }],
        label: ['13px', { lineHeight: '1.3', fontWeight: '600' }],
        caption: ['12px', { lineHeight: '1.3', fontWeight: '500' }],
        badge: ['11px', { lineHeight: '1.2', letterSpacing: '0.2px', fontWeight: '600' }],
        metric: ['28px', { lineHeight: '1.1', letterSpacing: '-0.3px', fontWeight: '700' }],
        button: ['15px', { lineHeight: '1.2', fontWeight: '600' }],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 41, 30, 0.06)',
        raised: '0 4px 12px rgba(16, 41, 30, 0.10)',
        overlay: '0 12px 32px rgba(16, 41, 30, 0.18)',
      },
      maxWidth: {
        content: '1200px',
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.5s infinite',
      },
    },
  },
  plugins: [],
};
