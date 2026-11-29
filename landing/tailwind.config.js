// Design system from the tidy-pixel-lab reference (senior dev, November 2026).
// Utilities only apply inside an element with class "tw", so pages not yet redesigned
// keep their own CSS. Colour tokens are prefixed --md-* to avoid clashing with the
// older stylesheet's variables (--muted, --line, ...).
const token = (name) => `hsl(var(--md-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  important: '.tw',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  corePlugins: { preflight: false },
  theme: {
    container: { center: true, padding: '2rem', screens: { '2xl': '1400px' } },
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', 'sans-serif'],
        body: ['"DM Sans Variable"', '"DM Sans"', 'sans-serif'],
      },
      colors: {
        border: token('border'),
        input: token('input'),
        ring: token('ring'),
        background: token('background'),
        foreground: token('foreground'),
        primary: { DEFAULT: token('primary'), foreground: token('primary-foreground') },
        secondary: { DEFAULT: token('secondary'), foreground: token('secondary-foreground') },
        destructive: { DEFAULT: token('destructive'), foreground: token('destructive-foreground') },
        muted: { DEFAULT: token('muted'), foreground: token('muted-foreground') },
        accent: { DEFAULT: token('accent'), foreground: token('accent-foreground') },
        card: { DEFAULT: token('card'), foreground: token('card-foreground') },
        surface: { DEFAULT: token('surface'), foreground: token('surface-foreground') },
        dashboard: {
          nav: token('dashboard-nav'),
          'nav-elevated': token('dashboard-nav-elevated'),
          'nav-foreground': token('dashboard-nav-foreground'),
          canvas: token('dashboard-canvas'),
          shadow: token('dashboard-shadow'),
        },
        emerald: { DEFAULT: token('emerald'), light: token('emerald-light') },
      },
      borderRadius: {
        lg: 'var(--md-radius)',
        md: 'calc(var(--md-radius) - 2px)',
        sm: 'calc(var(--md-radius) - 4px)',
        xl: 'calc(var(--md-radius) + 4px)',
        '2xl': 'calc(var(--md-radius) + 8px)',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: { 'fade-in': 'fade-in 0.6s ease-out both' },
    },
  },
  plugins: [],
};
