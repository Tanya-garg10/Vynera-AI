// Vynera AI Public Website Theme - Distinctive Editorial Design
// Brand: Deep forest-black, charcoal, warm ivory, acid-lime green, muted sage

export const publicColors = {
  // Background colors - Deep forest-black and charcoal
  background: {
    DEFAULT: '#050a08',    // Deep forest-black
    secondary: '#0d1210',  // Charcoal
    tertiary: '#111a16',   // Lighter charcoal
  },

  // Text colors - Warm ivory tones
  text: {
    primary: '#f5f0e6',    // Warm ivory
    secondary: '#d4cfcc',  // Muted ivory
    tertiary: '#9a958a',   // Sage grey
    muted: '#6a6560',      // Steel grey
  },

  // Accent colors - Acid lime and sage
  accent: {
    lime: '#c4f000',       // Acid lime (primary)
    limeDark: '#a3cc00',   // Darker lime
    sage: '#8a9a7a',       // Muted sage
    olive: '#6a7a5a',      // Olive green
  },

  // Semantic colors
  success: '#7ab800',
  warning: '#e8a800',
  error: '#c44400',
  info: '#4a8acc',

  // Border colors
  border: {
    DEFAULT: 'rgba(245, 240, 230, 0.08)',
    light: 'rgba(245, 240, 230, 0.12)',
    accent: 'rgba(196, 240, 0, 0.25)',
    focus: 'rgba(196, 240, 0, 0.4)',
  },

  // Gradients
  gradients: {
    primary: 'linear-gradient(135deg, #c4f000 0%, #8a9a7a 100%)',
    primaryHover: 'linear-gradient(135deg, #a3cc00 0%, #6a7a5a 100%)',
    subtle: 'linear-gradient(180deg, #111a16 0%, #0d1210 100%)',
  },
} as const;

export const publicTypography = {
  fontFamily: {
    display: '"Playfair Display", "Source Serif 4", Georgia, serif',
    body: '"Inter", system-ui, sans-serif',
    mono: '"JetBrains Mono", monospace',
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

export const publicSpacing = {
  section: 'clamp(4rem, 10vw, 8rem)',
  container: 'clamp(1rem, 5vw, 2rem)',
} as const;
