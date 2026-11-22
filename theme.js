// Shared Tailwind (CDN) theme for every 0xCMS page. Load right after the
// Tailwind CDN script. Token names (void/panel/neon/plasma/mint) are kept so
// existing markup restyles without class changes:
//   neon   -> the single accent (CTAs, links, highlights)
//   plasma -> muted secondary text
//   mint   -> soft sage for dates, ticks, success
// Colours and fonts resolve to CSS variables defined in theme.css, so the
// style panel (style-panel.js) can change them at runtime.
(function () {
  const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;
  const slate = {};
  [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].forEach((n) => {
    slate[n] = c(`slate-${n}`);
  });

  tailwind.config = {
    theme: {
      extend: {
        colors: {
          void: c('void'),
          panel: c('panel'),
          neon: c('neon'),
          plasma: c('plasma'),
          mint: c('mint'),
          white: c('white'),
          slate,
        },
        borderRadius: {
          lg: '0.375rem',
          xl: '0.5rem',
          '2xl': '0.625rem',
          '3xl': '0.875rem',
        },
        // Tailwind's default sizes, scaled by --body-scale (xs–2xl) and
        // --heading-scale (3xl+). Line heights are the same ratios, unitless.
        fontSize: {
          xs: ['calc(0.75rem * var(--body-scale))', { lineHeight: '1.3333' }],
          sm: ['calc(0.875rem * var(--body-scale))', { lineHeight: '1.4286' }],
          base: ['calc(1rem * var(--body-scale))', { lineHeight: '1.5' }],
          lg: ['calc(1.125rem * var(--body-scale))', { lineHeight: '1.5556' }],
          xl: ['calc(1.25rem * var(--body-scale))', { lineHeight: '1.4' }],
          '2xl': ['calc(1.5rem * var(--body-scale))', { lineHeight: '1.3333' }],
          '3xl': ['calc(1.875rem * var(--heading-scale))', { lineHeight: '1.2' }],
          '4xl': ['calc(2.25rem * var(--heading-scale))', { lineHeight: '1.1111' }],
          '5xl': ['calc(3rem * var(--heading-scale))', { lineHeight: '1' }],
          '6xl': ['calc(3.75rem * var(--heading-scale))', { lineHeight: '1' }],
          '7xl': ['calc(4.5rem * var(--heading-scale))', { lineHeight: '1' }],
          '8xl': ['calc(6rem * var(--heading-scale))', { lineHeight: '1' }],
          '9xl': ['calc(8rem * var(--heading-scale))', { lineHeight: '1' }],
        },
        fontFamily: {
          mono: ['var(--font-mono)'],
          sans: ['var(--font-sans)'],
        },
      },
    },
  };
})();
