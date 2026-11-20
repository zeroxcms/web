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
        fontFamily: {
          mono: ['var(--font-mono)'],
          sans: ['var(--font-sans)'],
        },
      },
    },
  };
})();
