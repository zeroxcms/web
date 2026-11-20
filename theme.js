// Shared Tailwind (CDN) theme for every 0xCMS page. Load right after the
// Tailwind CDN script. Token names (void/panel/neon/plasma/mint) are kept so
// existing markup restyles without class changes:
//   neon   -> the single accent (CTAs, links, highlights)
//   plasma -> muted secondary text
//   mint   -> soft sage for dates, ticks, success
tailwind.config = {
  theme: {
    extend: {
      colors: {
        void: '#0e0e0e',
        panel: '#161615',
        neon: '#d9ef6b',
        plasma: '#9a9f93',
        mint: '#aebf96',
        white: '#ecefe6',
        slate: {
          50: '#f6f7f3',
          100: '#eef0ea',
          200: '#e2e5dc',
          300: '#c9ccc3',
          400: '#9b9f97',
          500: '#74786f',
          600: '#575a53',
          700: '#3e403b',
          800: '#2a2b28',
          900: '#1b1c1a',
          950: '#121211',
        },
      },
      borderRadius: {
        lg: '0.375rem',
        xl: '0.5rem',
        '2xl': '0.625rem',
        '3xl': '0.875rem',
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        sans: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
};
