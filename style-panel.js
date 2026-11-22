// 0xCMS style panel — a floating control for trying out site styles.
// Toggles background layers, swaps fonts and edits the colour palette by
// writing the CSS variables declared in theme.css. Choices are remembered in
// this browser only (localStorage). "Copy CSS" exports the current look as a
// :root block that can be pasted into theme.css to make it permanent.
// Load in <head> after theme.js so a saved look applies before first paint.
(function () {
  const STORE_KEY = '0xcms-style-panel';
  const root = document.documentElement;

  // ── Options ────────────────────────────────────────────────────────────────
  const COLOR_FIELDS = [
    ['void', 'Background'],
    ['panel', 'Surface'],
    ['white', 'Text'],
    ['plasma', 'Muted'],
    ['neon', 'Accent'],
    ['mint', 'Secondary'],
  ];

  const PRESETS = {
    // Matches the :root palette in theme.css.
    Signal: { void: '#0e0e0e', panel: '#000000', white: '#ecefe6', plasma: '#9a9f93', neon: '#ff7b00', mint: '#3da1ff' },
    Ink: { void: '#0e0e0e', panel: '#161615', white: '#ecefe6', plasma: '#9a9f93', neon: '#d9ef6b', mint: '#aebf96' },
    Night: { void: '#0e1312', panel: '#151b1a', white: '#ecebe4', plasma: '#97a29b', neon: '#fff312', mint: '#a6c9b5' },
    Olive: { void: '#383c37', panel: '#40453f', white: '#d0d7be', plasma: '#a3aa94', neon: '#f2e6b8', mint: '#b9c4a0' },
    Graphite: { void: '#111214', panel: '#18191c', white: '#e8e9ec', plasma: '#8d9099', neon: '#7aa2ff', mint: '#9fb7d9' },
    Ember: { void: '#120f0d', panel: '#1a1613', white: '#f0e9e1', plasma: '#a39a90', neon: '#ff6a3d', mint: '#d9b48f' },
    Neon: { void: '#05010f', panel: '#0b0620', white: '#ffffff', plasma: '#a855f7', neon: '#22d3ee', mint: '#34d399' },
    // Hong Kong street: sage tenement walls, red neon, scaffold netting, bakery maroon.
    'Tong Lau': { void: '#191c1b', panel: '#212523', white: '#dfe3d8', plasma: '#919c8d', neon: '#b8dccb', mint: '#a7b3a2' },
    'Neon Sign': { void: '#141110', panel: '#1c1716', white: '#f0e6dc', plasma: '#a0928a', neon: '#ff3d3d', mint: '#f2b544' },
    Scaffold: { void: '#0f1a18', panel: '#152320', white: '#dfe8e2', plasma: '#8ea39b', neon: '#2fbf9f', mint: '#c9a46a' },
    Bakery: { void: '#1a1211', panel: '#231817', white: '#f2e6da', plasma: '#a8938a', neon: '#e4b45c', mint: '#c96a5a' },
    // Victoria Harbour at night: gold tower, blue signs, red reflections, ferry lights.
    Harbour: { void: '#0a0e11', panel: '#12171c', white: '#eef0e3', plasma: '#888896', neon: '#e6ae3b', mint: '#ede1ad' },
    Skyline: { void: '#0e1218', panel: '#161b23', white: '#e9ecf2', plasma: '#8a8d9c', neon: '#5cb4d6', mint: '#d0607a' },
    Reflection: { void: '#1a1822', panel: '#221f2b', white: '#ece6ee', plasma: '#9b8f9f', neon: '#e0567a', mint: '#b48a99' },
    Ferry: { void: '#15171d', panel: '#1d2027', white: '#f0ebdc', plasma: '#a39d8a', neon: '#6fcf97', mint: '#d9a86c' },
    // Neon street corner: orange-red tubes, gold signs, pink/blue frames, lit shopfronts.
    Mahjong: { void: '#170b08', panel: '#20110d', white: '#f5e5cf', plasma: '#a48a7c', neon: '#f6823f', mint: '#fdbf3b' },
    Gold: { void: '#130b0a', panel: '#1c1210', white: '#f5e5af', plasma: '#a8957a', neon: '#fdbf3b', mint: '#f08a5d' },
    'Night Market': { void: '#110d1a', panel: '#1a1426', white: '#ece4f2', plasma: '#9a90ad', neon: '#ff4fa3', mint: '#6f8cff' },
    'Cha Chaan Teng': { void: '#100c0b', panel: '#191312', white: '#f3e6c8', plasma: '#9f9384', neon: '#f2dc9a', mint: '#3fa3c4' },
  };
  const DEFAULT_PRESET = 'Signal';

  // Google Fonts axis spec per family ('' = the family's single default weight).
  const SANS_FONTS = {
    'Space Grotesk': 'wght@300;400;500;600;700',
    Inter: 'wght@300;400;500;600;700',
    Geist: 'wght@300;400;500;600;700',
    Manrope: 'wght@300;400;500;600;700',
    'DM Sans': 'wght@300;400;500;600;700',
    'IBM Plex Sans': 'wght@300;400;500;600;700',
    Barlow: 'wght@300;400;500;600;700',
    'Barlow Condensed': 'wght@300;400;500;600;700',
  };
  const SERIF_FONTS = {
    'Instrument Serif': '',
    Fraunces: 'wght@300;400;500;600;700',
  };
  const MONO_FONTS = {
    'JetBrains Mono': 'wght@400;500;700',
    'Geist Mono': 'wght@300;400;500;600;700',
    'IBM Plex Mono': 'wght@300;400;500;600;700',
    'Space Mono': 'wght@400;700',
    'DM Mono': 'wght@300;400;500',
  };
  const ALL_FONTS = { ...SANS_FONTS, ...SERIF_FONTS, ...MONO_FONTS };

  const DEFAULTS = {
    webgl: true,
    grid: true,
    terminal: false, // home page hero terminal box
    preset: DEFAULT_PRESET,
    colors: null, // null = theme.css defaults untouched
    heading: 'Barlow Condensed',
    body: 'Barlow',
    mono: 'Geist Mono',
    weight: 400,
    tracking: -0.04,
    headingSize: 1.45, // multiplier
    bodySize: 0.9, // multiplier
  };

  // Where each slate shade sits between background (0) and text (1).
  const SLATE_MIX = { 50: 1, 100: 0.98, 200: 0.955, 300: 0.84, 400: 0.63, 500: 0.46, 600: 0.33, 700: 0.22, 800: 0.126, 900: 0.06, 950: 0.02 };

  // ── State ──────────────────────────────────────────────────────────────────
  let state = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') state = { ...DEFAULTS, ...saved };
  } catch (_) { /* storage unavailable: use defaults */ }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) { /* ignore */ }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  const hexToRgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const channels = (rgb) => rgb.map((v) => Math.round(v)).join(' ');
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  function fontStack(name) {
    if (name in MONO_FONTS) return `"${name}", ui-monospace, SFMono-Regular, Menlo, monospace`;
    if (name in SERIF_FONTS) return `"${name}", ui-serif, Georgia, serif`;
    return `"${name}", ui-sans-serif, system-ui, sans-serif`;
  }

  const loadedFonts = new Set();
  function ensureFont(name) {
    if (loadedFonts.has(name) || !(name in ALL_FONTS)) return;
    loadedFonts.add(name);
    const axis = ALL_FONTS[name];
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}${axis ? ':' + axis : ''}&display=swap`;
    document.head.appendChild(link);
  }

  function currentColors() {
    return state.colors || PRESETS[DEFAULT_PRESET];
  }

  // ── Apply ──────────────────────────────────────────────────────────────────
  function apply() {
    root.classList.toggle('sp-no-webgl', !state.webgl);
    root.classList.toggle('sp-no-grid', !state.grid);
    root.classList.toggle('sp-no-terminal', !state.terminal);

    const colorVars = ['void', 'panel', 'white', 'plasma', 'neon', 'mint']
      .concat(Object.keys(SLATE_MIX).map((n) => `slate-${n}`));
    if (state.colors) {
      for (const [key] of COLOR_FIELDS) {
        root.style.setProperty(`--c-${key}`, channels(hexToRgb(state.colors[key])));
      }
      const bg = hexToRgb(state.colors.void);
      const fg = hexToRgb(state.colors.white);
      for (const [n, t] of Object.entries(SLATE_MIX)) {
        root.style.setProperty(`--c-slate-${n}`, channels(mix(bg, fg, t)));
      }
    } else {
      colorVars.forEach((v) => root.style.removeProperty(`--c-${v}`));
    }

    const fontVars = [
      ['--font-heading', state.heading, DEFAULTS.heading],
      ['--font-sans', state.body, DEFAULTS.body],
      ['--font-mono', state.mono, DEFAULTS.mono],
    ];
    const fontsChanged = fontVars.some(([, name, def]) => name !== def);
    for (const [prop, name] of fontVars) {
      if (fontsChanged) {
        ensureFont(name);
        root.style.setProperty(prop, fontStack(name));
      } else {
        root.style.removeProperty(prop);
      }
    }
    root.style.setProperty('--heading-weight', String(state.weight));
    root.style.setProperty('--heading-tracking', `${state.tracking}em`);
    root.style.setProperty('--heading-scale', String(state.headingSize));
    root.style.setProperty('--body-scale', String(state.bodySize));

    if (typeof window.__bgRefreshPalette === 'function') window.__bgRefreshPalette();
  }

  function cssExport() {
    const cs = getComputedStyle(root);
    const lines = [':root {'];
    for (const [key, label] of COLOR_FIELDS) {
      lines.push(`  --c-${key}: ${cs.getPropertyValue(`--c-${key}`).trim()}; /* ${label.toLowerCase()} */`);
    }
    for (const n of Object.keys(SLATE_MIX)) {
      lines.push(`  --c-slate-${n}: ${cs.getPropertyValue(`--c-slate-${n}`).trim()};`);
    }
    lines.push(`  --font-sans: ${fontStack(state.body)};`);
    lines.push(`  --font-heading: ${state.heading === state.body ? 'var(--font-sans)' : fontStack(state.heading)};`);
    lines.push(`  --font-mono: ${fontStack(state.mono)};`);
    lines.push(`  --heading-weight: ${state.weight};`);
    lines.push(`  --heading-tracking: ${state.tracking}em;`);
    lines.push(`  --heading-scale: ${state.headingSize};`);
    lines.push(`  --body-scale: ${state.bodySize};`);
    lines.push('}');
    const off = [!state.webgl && 'WebGL background', !state.grid && 'dot grid', !state.terminal && 'hero terminal'].filter(Boolean);
    if (off.length) lines.push(`/* hidden: ${off.join(', ')} */`);
    return lines.join('\n');
  }

  apply();

  // ── Panel UI ───────────────────────────────────────────────────────────────
  const PANEL_CSS = `
    .sp-btn, .sp-panel, .sp-panel * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
    .sp-btn { position: fixed; right: 16px; bottom: 16px; z-index: 9999; height: 40px; padding: 0 14px; border-radius: 999px;
      border: 1px solid #3a3a3a; background: #141414; color: #eee; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 8px;
      box-shadow: 0 6px 24px rgba(0,0,0,.4); }
    .sp-btn:hover { border-color: #666; }
    .sp-panel { position: fixed; right: 16px; bottom: 66px; z-index: 9999; width: min(320px, calc(100vw - 32px)); max-height: calc(100vh - 96px);
      overflow-y: auto; background: #141414; color: #e6e6e6; border: 1px solid #333; border-radius: 12px; padding: 14px 16px 16px;
      font-size: 13px; line-height: 1.4; box-shadow: 0 12px 40px rgba(0,0,0,.5); }
    .sp-panel[hidden] { display: none; }
    .sp-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
    .sp-title { font-weight: 600; font-size: 14px; }
    .sp-x { background: none; border: 0; color: #999; font-size: 18px; cursor: pointer; line-height: 1; padding: 4px; }
    .sp-head-btns { display: flex; align-items: center; gap: 6px; }
    .sp-undo { background: #1e1e1e; border: 1px solid #383838; color: #eee; border-radius: 6px; padding: 4px 10px; font-size: 12px; cursor: pointer; }
    .sp-undo:hover:not(:disabled) { border-color: #666; }
    .sp-undo:disabled { opacity: .35; cursor: default; }
    .sp-x:hover { color: #fff; }
    .sp-sec { border-top: 1px solid #2a2a2a; padding-top: 12px; margin-top: 12px; }
    .sp-label { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: #8a8a8a; margin-bottom: 8px; }
    .sp-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 4px 0; }
    .sp-row > span { color: #cfcfcf; }
    .sp-panel select { background: #1e1e1e; color: #eee; border: 1px solid #383838; border-radius: 6px; padding: 5px 6px; font-size: 13px; width: 160px; }
    .sp-panel input[type=color] { width: 44px; height: 26px; border: 1px solid #383838; border-radius: 6px; background: #1e1e1e; padding: 2px; cursor: pointer; }
    .sp-panel input[type=range] { width: 160px; accent-color: #ddd; }
    .sp-panel input[type=checkbox] { width: 16px; height: 16px; accent-color: #ddd; cursor: pointer; }
    .sp-presets { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 8px; }
    .sp-preset { display: flex; flex-direction: column; gap: 5px; align-items: stretch; padding: 6px; border-radius: 8px; border: 1px solid #333;
      background: #1a1a1a; color: #ddd; font-size: 11px; cursor: pointer; text-align: left; }
    .sp-preset:hover { border-color: #666; }
    .sp-preset[aria-pressed=true] { border-color: #eee; }
    .sp-swatch { display: flex; height: 14px; border-radius: 4px; overflow: hidden; }
    .sp-swatch i { flex: 1; }
    .sp-actions { display: flex; gap: 8px; margin-top: 14px; }
    .sp-action { flex: 1; padding: 8px; border-radius: 8px; border: 1px solid #383838; background: #1e1e1e; color: #eee; font-size: 13px; cursor: pointer; }
    .sp-action:hover { border-color: #666; }
    .sp-action.primary { background: #eee; color: #111; border-color: #eee; }
    .sp-val { font-variant-numeric: tabular-nums; color: #999; font-size: 12px; min-width: 52px; text-align: right; }
  `;

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    }
    (children || []).forEach((c) => node.appendChild(c));
    return node;
  }

  function fontSelect(groups, value, onChange) {
    const select = el('select', { onchange: (e) => onChange(e.target.value) });
    for (const [label, fonts] of groups) {
      const group = el('optgroup', { label });
      Object.keys(fonts).forEach((name) => group.appendChild(el('option', { value: name, text: name })));
      select.appendChild(group);
    }
    select.value = value;
    return select;
  }

  function buildPanel() {
    document.head.appendChild(el('style', { text: PANEL_CSS }));

    const panel = el('div', { class: 'sp-panel', role: 'dialog', 'aria-label': 'Style panel', hidden: '' });
    const toggle = el('button', { class: 'sp-btn', type: 'button', 'aria-expanded': 'false', text: 'Aa  Style' });
    const setOpen = (open) => {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setOpen(panel.hidden));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

    // Undo history: one entry per finished change. Sliders and colour pickers
    // update live while dragging (live = true) and commit on release ('change').
    const HISTORY_LIMIT = 50;
    const history = [];
    let committed = JSON.stringify(state);
    let undoBtn = null;
    const refreshUndo = () => { if (undoBtn) undoBtn.disabled = history.length === 0; };
    const commit = () => {
      const snap = JSON.stringify(state);
      if (snap === committed) return;
      history.push(committed);
      if (history.length > HISTORY_LIMIT) history.shift();
      committed = snap;
      refreshUndo();
    };
    const undo = () => {
      if (!history.length) return;
      committed = history.pop();
      state = JSON.parse(committed);
      apply();
      save();
      render();
    };

    const update = (patch, live = false) => {
      Object.assign(state, patch);
      apply();
      save();
      if (!live) commit();
    };

    function render() {
      panel.textContent = '';

      undoBtn = el('button', { class: 'sp-undo', type: 'button', text: 'Undo', onclick: undo });
      refreshUndo();
      panel.appendChild(el('div', { class: 'sp-head' }, [
        el('span', { class: 'sp-title', text: 'Style panel' }),
        el('span', { class: 'sp-head-btns' }, [
          undoBtn,
          el('button', { class: 'sp-x', type: 'button', 'aria-label': 'Close', text: '×', onclick: () => setOpen(false) }),
        ]),
      ]));

      // Background
      const checkbox = (key) => {
        const input = el('input', { type: 'checkbox', onchange: (e) => update({ [key]: e.target.checked }) });
        input.checked = state[key];
        return input;
      };
      const slider = (key, min, max, step, fmt) => {
        const val = el('span', { class: 'sp-val', text: fmt(state[key]) });
        const input = el('input', {
          type: 'range', min: String(min), max: String(max), step: String(step), value: String(state[key]),
          oninput: (e) => { const v = Number(e.target.value); val.textContent = fmt(v); update({ [key]: v }, true); },
          onchange: commit,
        });
        return el('span', { class: 'sp-row' }, [input, val]);
      };
      panel.appendChild(el('div', { class: 'sp-sec' }, [
        el('div', { class: 'sp-label', text: 'Background' }),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Animated node field' }), checkbox('webgl')]),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Dot grid' }), checkbox('grid')]),
      ]));

      // Page elements, shown only on pages that have them.
      if (document.querySelector('.hero-terminal')) {
        panel.appendChild(el('div', { class: 'sp-sec' }, [
          el('div', { class: 'sp-label', text: 'Page' }),
          el('label', { class: 'sp-row' }, [el('span', { text: 'Terminal box' }), checkbox('terminal')]),
        ]));
      }

      // Palette
      const colors = currentColors();
      const presetGrid = el('div', { class: 'sp-presets' });
      for (const [name, p] of Object.entries(PRESETS)) {
        const swatch = el('span', { class: 'sp-swatch' });
        ['void', 'white', 'plasma', 'neon'].forEach((k) => {
          const i = document.createElement('i');
          i.style.background = p[k];
          swatch.appendChild(i);
        });
        presetGrid.appendChild(el('button', {
          class: 'sp-preset',
          type: 'button',
          'aria-pressed': String(state.preset === name),
          onclick: () => { update({ preset: name, colors: name === DEFAULT_PRESET ? null : { ...p } }); render(); },
        }, [swatch, el('span', { text: name })]));
      }
      const colorRows = COLOR_FIELDS.map(([key, label]) => {
        const input = el('input', {
          type: 'color',
          value: colors[key],
          oninput: (e) => {
            update({ preset: 'Custom', colors: { ...currentColors(), [key]: e.target.value } }, true);
            presetGrid.querySelectorAll('.sp-preset').forEach((b) => b.setAttribute('aria-pressed', 'false'));
          },
          onchange: commit,
        });
        return el('label', { class: 'sp-row' }, [el('span', { text: label }), input]);
      });
      panel.appendChild(el('div', { class: 'sp-sec' }, [el('div', { class: 'sp-label', text: 'Palette' }), presetGrid, ...colorRows]));

      // Type
      const headingGroups = [['Sans', SANS_FONTS], ['Serif', SERIF_FONTS], ['Mono', MONO_FONTS]];
      const weight = el('select', { onchange: (e) => update({ weight: Number(e.target.value) }) });
      [300, 400, 500, 600, 700].forEach((w) => weight.appendChild(el('option', { value: String(w), text: String(w) })));
      weight.value = String(state.weight);
      const trackingVal = el('span', { class: 'sp-val', text: `${state.tracking}em` });
      const tracking = el('input', {
        type: 'range', min: '-0.08', max: '0.02', step: '0.005', value: String(state.tracking),
        oninput: (e) => { const v = Number(e.target.value); trackingVal.textContent = `${v}em`; update({ tracking: v }, true); },
        onchange: commit,
      });
      panel.appendChild(el('div', { class: 'sp-sec' }, [
        el('div', { class: 'sp-label', text: 'Type' }),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Headings' }), fontSelect(headingGroups, state.heading, (v) => update({ heading: v }))]),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Body' }), fontSelect([['Sans', SANS_FONTS], ['Serif', SERIF_FONTS]], state.body, (v) => update({ body: v }))]),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Code & labels' }), fontSelect([['Mono', MONO_FONTS]], state.mono, (v) => update({ mono: v }))]),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Heading weight' }), weight]),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Heading tracking' }), el('span', { class: 'sp-row' }, [tracking, trackingVal])]),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Heading size' }), slider('headingSize', 0.6, 1.6, 0.05, (v) => `${Math.round(v * 100)}%`)]),
        el('label', { class: 'sp-row' }, [el('span', { text: 'Body size' }), slider('bodySize', 0.85, 1.3, 0.05, (v) => `${Math.round(v * 100)}%`)]),
      ]));

      // Actions
      const copyBtn = el('button', { class: 'sp-action primary', type: 'button', text: 'Copy CSS' });
      copyBtn.addEventListener('click', async () => {
        const css = cssExport();
        try {
          await navigator.clipboard.writeText(css);
          copyBtn.textContent = 'Copied ✓';
        } catch (_) {
          window.prompt('Copy this CSS:', css);
        }
        setTimeout(() => { copyBtn.textContent = 'Copy CSS'; }, 1600);
      });
      panel.appendChild(el('div', { class: 'sp-actions' }, [
        el('button', { class: 'sp-action', type: 'button', text: 'Reset', onclick: () => { state = { ...DEFAULTS }; apply(); save(); commit(); render(); } }),
        copyBtn,
      ]));
    }

    render();
    document.body.appendChild(panel);
    document.body.appendChild(toggle);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildPanel);
  else buildPanel();
})();
