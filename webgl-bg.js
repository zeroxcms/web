// 0xCMS landing — WebGL background (three.js)
// A drifting "node network" particle field with proximity links, rendered
// behind the page content. The network grows denser as the page scrolls, and
// nodes near the pointer move aside and link to it.
// Classic script (not a module) so it also works when the page is opened
// directly from disk via file://, where local module imports are blocked.
(function () {
const canvas = document.getElementById('bg-canvas');
if (!canvas || typeof THREE === 'undefined') {
  console.warn('0xCMS bg: three.js not loaded, skipping WebGL background');
  return;
}
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (err) {
  console.warn('0xCMS bg: WebGL unavailable, skipping background', err);
  return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0e0e0e, 0.028);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 16;

// ── Node field ───────────────────────────────────────────────────────────────
// MIN_NODES are visible at the top of the page; scrolling to the bottom fades
// in the rest, up to MAX_NODES, and stretches the link distance.
const MIN_NODES = 160;
const MAX_NODES = 320;
const FIELD = { x: 30, y: 18, z: 12 };
const LINK_DIST = { top: 4.2, bottom: 4.7 };

// Pointer interaction, in world units on the z = 0 plane.
const POINTER_RADIUS = 3.6;
const POINTER_PUSH = 1.3;
const POINTER_LINKS = 48;

const base = new Float32Array(MAX_NODES * 3); // drifting positions
const offset = new Float32Array(MAX_NODES * 3); // eased pointer displacement
const positions = new Float32Array(MAX_NODES * 3); // base + offset, rendered
const velocities = new Float32Array(MAX_NODES * 3);
const baseColors = new Float32Array(MAX_NODES * 3);
const nodeColors = new Float32Array(MAX_NODES * 3); // baseColors × fade
const fade = new Float32Array(MAX_NODES); // 0 hidden … 1 fully shown

// Mostly text-coloured and muted nodes, with the occasional accent node.
// Colours come from theme.css variables so the style panel can change them.
const PALETTE_VARS = ['--c-white', '--c-white', '--c-plasma', '--c-plasma', '--c-neon'];
const palette = PALETTE_VARS.map(() => new THREE.Color());
const accent = new THREE.Color();
const nodeSlots = new Uint8Array(MAX_NODES);

function cssColor(name, target) {
  const parts = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) target.setRGB(parts[0] / 255, parts[1] / 255, parts[2] / 255);
  return target;
}

for (let i = 0; i < MAX_NODES; i++) {
  base[i * 3] = (Math.random() - 0.5) * FIELD.x;
  base[i * 3 + 1] = (Math.random() - 0.5) * FIELD.y;
  base[i * 3 + 2] = (Math.random() - 0.5) * FIELD.z;
  velocities[i * 3] = (Math.random() - 0.5) * 0.012;
  velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.012;
  velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.012;
  nodeSlots[i] = Math.floor(Math.random() * palette.length);
}
positions.set(base);

const nodeGeo = new THREE.BufferGeometry();
nodeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
nodeGeo.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));

const nodeMat = new THREE.PointsMaterial({
  size: 0.1,
  vertexColors: true,
  transparent: true,
  opacity: 0.7,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  sizeAttenuation: true,
});
scene.add(new THREE.Points(nodeGeo, nodeMat));

// ── Links (node ↔ node, plus pointer ↔ node) ─────────────────────────────────
const MAX_LINKS = MAX_NODES * 10 + POINTER_LINKS;
const linkPositions = new Float32Array(MAX_LINKS * 6);
const linkColors = new Float32Array(MAX_LINKS * 6);
const linkGeo = new THREE.BufferGeometry();
linkGeo.setAttribute('position', new THREE.BufferAttribute(linkPositions, 3));
linkGeo.setAttribute('color', new THREE.BufferAttribute(linkColors, 3));

const linkMat = new THREE.LineBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.22,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
scene.add(new THREE.LineSegments(linkGeo, linkMat));

// ── Scroll + pointer state ───────────────────────────────────────────────────
const scroll = { target: 0, value: 0 };
function readScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scroll.target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
}
readScroll();
scroll.value = scroll.target;

const mouse = { x: 0, y: 0 }; // -1…1, for camera parallax
const pointer = { active: false, strength: 0, world: new THREE.Vector3() };
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const ndc = new THREE.Vector2();

function activeCount() {
  return MIN_NODES + Math.round((MAX_NODES - MIN_NODES) * scroll.value);
}

function updateColors() {
  for (let i = 0; i < MAX_NODES * 3; i++) nodeColors[i] = baseColors[i] * fade[(i / 3) | 0];
  nodeGeo.attributes.color.needsUpdate = true;
}

function updateLinks() {
  const linkDist = LINK_DIST.top + (LINK_DIST.bottom - LINK_DIST.top) * scroll.value;
  let link = 0;
  const addLink = (ax, ay, az, bx, by, bz, ca, cb, k) => {
    const o = link * 6;
    linkPositions[o] = ax; linkPositions[o + 1] = ay; linkPositions[o + 2] = az;
    linkPositions[o + 3] = bx; linkPositions[o + 4] = by; linkPositions[o + 5] = bz;
    linkColors[o] = ca.r * k; linkColors[o + 1] = ca.g * k; linkColors[o + 2] = ca.b * k;
    linkColors[o + 3] = cb.r * k; linkColors[o + 4] = cb.g * k; linkColors[o + 5] = cb.b * k;
    link++;
  };
  const ci = new THREE.Color();
  const cj = new THREE.Color();

  for (let i = 0; i < MAX_NODES && link < MAX_LINKS - POINTER_LINKS; i++) {
    if (fade[i] < 0.01) continue;
    const ix = positions[i * 3];
    const iy = positions[i * 3 + 1];
    const iz = positions[i * 3 + 2];
    ci.setRGB(baseColors[i * 3], baseColors[i * 3 + 1], baseColors[i * 3 + 2]);
    for (let j = i + 1; j < MAX_NODES && link < MAX_LINKS - POINTER_LINKS; j++) {
      if (fade[j] < 0.01) continue;
      const dx = ix - positions[j * 3];
      const dy = iy - positions[j * 3 + 1];
      const dz = iz - positions[j * 3 + 2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist > linkDist) continue;
      cj.setRGB(baseColors[j * 3], baseColors[j * 3 + 1], baseColors[j * 3 + 2]);
      addLink(ix, iy, iz, positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2], ci, cj,
        (1 - dist / linkDist) * Math.min(fade[i], fade[j]));
    }
  }

  // The pointer acts as one more node: brighter accent links to its neighbours.
  if (pointer.strength > 0.01) {
    const { x: px, y: py, z: pz } = pointer.world;
    const reach = POINTER_RADIUS * 1.25;
    let added = 0;
    for (let i = 0; i < MAX_NODES && added < POINTER_LINKS; i++) {
      if (fade[i] < 0.01) continue;
      const dx = positions[i * 3] - px;
      const dy = positions[i * 3 + 1] - py;
      const dz = positions[i * 3 + 2] - pz;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist > reach) continue;
      addLink(px, py, pz, positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2], accent, accent,
        (1 - dist / reach) * fade[i] * pointer.strength * 2.2);
      added++;
    }
  }

  linkGeo.setDrawRange(0, link * 2);
  linkGeo.attributes.position.needsUpdate = true;
  linkGeo.attributes.color.needsUpdate = true;
}

// ── Palette refresh (called by style-panel.js) ───────────────────────────────
function refreshPalette() {
  PALETTE_VARS.forEach((v, i) => cssColor(v, palette[i]));
  cssColor('--c-neon', accent);
  for (let i = 0; i < MAX_NODES; i++) {
    const c = palette[nodeSlots[i]];
    baseColors[i * 3] = c.r;
    baseColors[i * 3 + 1] = c.g;
    baseColors[i * 3 + 2] = c.b;
  }
  cssColor('--c-void', scene.fog.color);
  updateColors();
  updateLinks();
  if (reducedMotion) renderer.render(scene, camera);
}

// Start with the nodes for the current scroll position already visible.
for (let i = 0; i < activeCount(); i++) fade[i] = 1;
refreshPalette();
window.__bgRefreshPalette = refreshPalette;

// ── Events ───────────────────────────────────────────────────────────────────
window.addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  pointer.active = true;
}, { passive: true });
document.addEventListener('pointerleave', () => { pointer.active = false; });
window.addEventListener('blur', () => { pointer.active = false; });
window.addEventListener('scroll', readScroll, { passive: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  readScroll();
});

// ── Animation loop ───────────────────────────────────────────────────────────
const HALF = { x: FIELD.x / 2, y: FIELD.y / 2, z: FIELD.z / 2 };
const clock = new THREE.Clock();

function tick() {
  const t = clock.getElapsedTime();

  // Ease toward the scrolled density and fade nodes in or out to match it.
  scroll.value += (scroll.target - scroll.value) * 0.05;
  const count = activeCount();
  for (let i = 0; i < MAX_NODES; i++) {
    fade[i] += ((i < count ? 1 : 0) - fade[i]) * 0.04;
  }

  // Where the pointer meets the z = 0 plane, from the current camera.
  pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * 0.08;
  if (pointer.active) {
    ndc.set(mouse.x, -mouse.y);
    raycaster.setFromCamera(ndc, camera);
    raycaster.ray.intersectPlane(plane, pointer.world);
  }

  for (let i = 0; i < MAX_NODES; i++) {
    const o = i * 3;
    for (let a = 0; a < 3; a++) {
      base[o + a] += velocities[o + a];
      const limit = a === 0 ? HALF.x : a === 1 ? HALF.y : HALF.z;
      if (base[o + a] > limit || base[o + a] < -limit) velocities[o + a] *= -1;
    }

    // Push nodes away from the pointer, eased so they glide back afterwards.
    let pushX = 0;
    let pushY = 0;
    if (pointer.strength > 0.01) {
      const dx = base[o] - pointer.world.x;
      const dy = base[o + 1] - pointer.world.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
      if (dist < POINTER_RADIUS) {
        const k = (1 - dist / POINTER_RADIUS) ** 2 * POINTER_PUSH * pointer.strength;
        pushX = (dx / dist) * k;
        pushY = (dy / dist) * k;
      }
    }
    offset[o] += (pushX - offset[o]) * 0.08;
    offset[o + 1] += (pushY - offset[o + 1]) * 0.08;

    positions[o] = base[o] + offset[o];
    positions[o + 1] = base[o + 1] + offset[o + 1];
    positions[o + 2] = base[o + 2];
  }
  nodeGeo.attributes.position.needsUpdate = true;
  updateColors();
  updateLinks();

  // Ease camera toward the pointer, plus a slow ambient sway.
  camera.position.x += (mouse.x * 1.6 - camera.position.x) * 0.03;
  camera.position.y += (-mouse.y * 1.0 + Math.sin(t * 0.18) * 0.4 - camera.position.y) * 0.03;
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
  if (!reducedMotion) requestAnimationFrame(tick);
}

if (reducedMotion) {
  renderer.render(scene, camera);
} else {
  tick();
}
})();
