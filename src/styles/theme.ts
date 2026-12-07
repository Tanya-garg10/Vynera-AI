// Vynera AI Design System - Premium Theme Constants
// Brand: Deep forest-black, charcoal, warm ivory, acid-lime green, muted sage

export const colors = {
  // Background colors - Deep forest-black and charcoal surfaces
  background: {
    DEFAULT: '#050a08',    // Deep forest-black
    secondary: '#0d1210',  // Charcoal
    tertiary: '#111a16',   // Lighter charcoal
    elevated: '#182018',   // Elevated surface
  },

  // Typography colors - Warm ivory tones
  text: {
    primary: '#f5f0e6',    // Warm ivory
    secondary: '#d4cfcc',  // Muted ivory
    tertiary: '#9a958a',   // Sage grey
    muted: '#6a6560',      // Steel grey
    disabled: '#4a4540',   // Darker steel
  },

  // Brand accent colors - Acid lime and sage
  accent: {
    lime: '#c4f000',       // Acid lime (primary)
    limeDark: '#a3cc00',   // Darker lime
    sage: '#8a9a7a',       // Muted sage
    olive: '#6a7a5a',      // Olive green
  },

  // Semantic colors
  success: {
    DEFAULT: '#7ab800',    // Success green
    light: '#9ad400',
    dark: '#5a8800',
  },
  warning: {
    DEFAULT: '#e8a800',    // Warning amber
    light: '#f0c800',
    dark: '#b88600',
  },
  error: {
    DEFAULT: '#c44400',    // Error orange-red
    light: '#e86400',
    dark: '#9a3400',
  },
  info: {
    DEFAULT: '#4a8acc',    // Info blue
    light: '#6aa8dc',
    dark: '#3a6a9c',
  },

  // Border colors
  border: {
    DEFAULT: 'rgba(245, 240, 230, 0.08)',
    light: 'rgba(245, 240, 230, 0.12)',
    hover: 'rgba(245, 240, 230, 0.16)',
    accent: 'rgba(196, 240, 0, 0.25)',
    focus: 'rgba(196, 240, 0, 0.4)',
  },

  // Gradient definitions
  gradients: {
    primary: 'linear-gradient(135deg, #c4f000 0%, #8a9a7a 100%)',
    primaryHover: 'linear-gradient(135deg, #a3cc00 0%, #6a7a5a 100%)',
    surface: 'linear-gradient(180deg, #111a16 0%, #0d1210 100%)',
    card: 'linear-gradient(145deg, #111a16 0%, #0d1210 100%)',
    subtle: 'linear-gradient(180deg, #182018 0%, #111a16 100%)',
  },
} as const;

export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '32px',
  '4xl': '40px',
  '5xl': '48px',
  '6xl': '64px',
} as const;

export const typography = {
  fontFamily: {
    display: '"Playfair Display", "Source Serif 4", Georgia, serif',
    body: '"Inter", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
  },
  fontSize: {
    hero: 'clamp(3rem, 6vw, 5rem)',
    h1: 'clamp(2rem, 4vw, 3rem)',
    h2: 'clamp(1.5rem, 3vw, 2rem)',
    h3: '1.25rem',
    body: '1rem',
    small: '0.875rem',
    tiny: '0.75rem',
  },
  fontWeight: {
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.1,
    normal: 1.5,
    relaxed: 1.75,
  },
  letterSpacing: {
    tight: '-0.02em',
    normal: '0',
    wide: '0.05em',
  },
} as const;

export const borderRadius = {
  sm: '0.375rem', // 6px
  md: '0.5rem', // 8px
  lg: '0.75rem', // 12px
  xl: '1rem', // 16px
  '2xl': '1.5rem', // 24px
  full: '9999px',
} as const;

export const shadows = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
  md: '0 2px 4px rgba(0, 0, 0, 0.3)',
  lg: '0 4px 8px rgba(0, 0, 0, 0.25)',
  xl: '0 8px 16px rgba(0, 0, 0, 0.2)',
  elegant: '0 2px 4px rgba(0, 0, 0, 0.2), 0 8px 16px rgba(0, 0, 0, 0.15), 0 16px 32px rgba(0, 0, 0, 0.1)',
  glow: {
    lime: '0 0 20px rgba(196, 240, 0, 0.2)',
    sage: '0 0 20px rgba(138, 154, 122, 0.2)',
    success: '0 0 20px rgba(122, 184, 0, 0.2)',
    warning: '0 0 20px rgba(232, 168, 0, 0.2)',
    error: '0 0 20px rgba(196, 68, 0, 0.2)',
  },
} as const;

export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  normal: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

export const zIndices = {
  base: 0,
  dropdown: 1000,
  sticky: 1100,
  modal: 1200,
  tooltip: 1300,
  toast: 1400,
} as const;
