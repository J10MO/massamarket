/* ============================================================================
   Ink theme transition
   ----------------------------------------------------------------------------
   Switching between light and night mode looks like a drop of ink hitting the
   page: an organic blot grows out of the toggle button, lopsided and wobbling,
   with thin splashes and a few splatters running ahead of its wet edge, until it
   has flooded the screen.

   Where the browser supports the View Transitions API the blot is a clip-path on
   the *new* page snapshot, so the other colour mode is revealed underneath the
   ink edge (no flash, no screenshot). Older browsers get an ink veil that floods
   the page in the target background colour and then fades into the new mode.

   The blot geometry is generated in JS because it depends on where the button is
   on screen at the moment of the click.
   ========================================================================== */

const TAU = Math.PI * 2;
const POINTS = 240; // vertices around the blot
const FRAMES = 26; // keyframes per transition (browsers interpolate between them)
const DURATION = 1150; // ms for the ink to reach the far corner
const FADE = 260; // ms veil fade-out (fallback path only)

/* The two page backgrounds â€” keep in sync with --cream in styles.css. */
const PAGE_BG = { light: '#fdfaf6', dark: '#171015' };

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a || 1));
  return t * t * (3 - 2 * t);
};
/* quick impact, long settle â€” how a drop of ink spreads on paper */
const easeOut = (t) => 1 - (1 - t) ** 1.35;
const r0 = (v) => Math.round(v);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function viewportInk(origin) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const x = Math.min(Math.max(origin?.x ?? w / 2, 0), w);
  const y = Math.min(Math.max(origin?.y ?? h / 2, 0), h);
  // far corner + a hair of margin, so the last frame covers the whole viewport
  const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  return { x, y, w, h, maxR: far * 1.04 + 8, seed: (Math.random() * 4294967296) >>> 0 };
}

/* Closed, smooth outline through the sampled points: quadratics through the
   midpoints (no polygon facets) written as compact relative commands. */
function smoothClosedPath(pts) {
  const n = pts.length;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let cx = mid(pts[n - 1], pts[0]);
  let d = `M${r0(cx[0])} ${r0(cx[1])}`;
  for (let i = 0; i < n; i += 1) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    d += `q${r0(p[0] - cx[0])} ${r0(p[1] - cx[1])} ${r0(m[0] - cx[0])} ${r0(m[1] - cx[1])}`;
    cx = m;
  }
  return `${d}Z`;
}

/**
 * Builds the blot for one transition: a lopsided main body with several scales
 * of lobes, a few thin splashes shooting out of the edge, and splatter that flies
 * ahead of it and is swallowed at the end.
 */
export function createInkBlot(origin) {
  const g = viewportInk(origin);
  const { x, y, maxR } = g;
  const rand = mulberry32(g.seed);

  // lobes per turn: 1..34 â€” one big lopsided bulge, then bulges, then a fine
  // inky grain. The phases drift, so the edge keeps creeping while it travels.
  const harmonics = [
    { k: 1, amp: 0.17, phase: rand() * TAU, speed: 0.9 },
    { k: 2, amp: 0.15, phase: rand() * TAU, speed: -1.2 },
    { k: 3, amp: 0.11, phase: rand() * TAU, speed: 1.7 },
    { k: 5, amp: 0.07, phase: rand() * TAU, speed: -2.3 },
    { k: 8, amp: 0.045, phase: rand() * TAU, speed: 2.9 },
    { k: 13, amp: 0.028, phase: rand() * TAU, speed: -3.6 },
    { k: 21, amp: 0.017, phase: rand() * TAU, speed: 4.4 },
    { k: 34, amp: 0.011, phase: rand() * TAU, speed: -5.2 },
  ];
  // thin splashes: narrow peaks that shoot out of the wet edge and retract
  const arms = Array.from({ length: 5 }, () => ({
    a: rand() * TAU,
    w: 0.035 + rand() * 0.07,
    amp: 0.05 + rand() * 0.1, // أ— the current radius
    swing: (rand() - 0.5) * 1.2,
    t0: 0.02 + rand() * 0.26,
  }));
  // splatter: little irregular blobs thrown ahead of the edge
  const splats = Array.from({ length: 8 }, (_, i) => ({
    a: rand() * TAU,
    ahead: 0.02 + rand() * 0.16,
    size: (i < 2 ? 14 : 6) + rand() * 11,
    grow: 0.85 + rand() * 0.5,
    t0: 0.04 + rand() * 0.32,
    drift: (rand() - 0.5) * 1.2,
    rot: rand() * TAU,
    shape: Array.from({ length: 9 }, () => 0.6 + rand() * 0.75),
  }));

  function pathAt(progress) {
    const t = clamp01(progress);
    const base = maxR * easeOut(t);
    // the outline settles into a clean disc at the end, so the last frame is
    // guaranteed to cover every corner of the viewport
    const calm = 1 - smoothstep(0.78, 1, t);
    const grow = smoothstep(0, 0.16, t);

    const pts = [];
    for (let i = 0; i < POINTS; i += 1) {
      const th = (i / POINTS) * TAU;
      let m = 0;
      for (let h = 0; h < harmonics.length; h += 1) {
        const { k, amp, phase, speed } = harmonics[h];
        m += amp * Math.sin(k * th + phase + speed * t);
      }
      let r = base * (1 + m * grow * calm);

      for (let a = 0; a < arms.length; a += 1) {
        const arm = arms[a];
        const life = smoothstep(arm.t0, arm.t0 + 0.16, t) * calm;
        if (life <= 0) continue;
        const ang = arm.a + arm.swing * t;
        const d = Math.abs(((((th - ang + Math.PI) % TAU) + TAU) % TAU) - Math.PI);
        r += base * arm.amp * life * Math.max(0, 1 - d / arm.w) ** 1.6;
      }

      pts.push([x + Math.cos(th) * r, y + Math.sin(th) * r]);
    }
    let d = smoothClosedPath(pts);

    for (let i = 0; i < splats.length; i += 1) {
      const s = splats[i];
      const born = smoothstep(s.t0, s.t0 + 0.18, t);
      const absorbed = 1 - smoothstep(0.8, 1, t);
      const size = s.size * s.grow * born * absorbed;
      if (size < 0.4) {
        d += smoothClosedPath([[x, y], [x, y], [x, y], [x, y]]);
        continue;
      }
      const ang = s.a + s.drift * t;
      const dist = base * (1 + s.ahead) + size * 1.2 + 8;
      const cx = x + Math.cos(ang) * dist;
      const cy = y + Math.sin(ang) * dist;
      const rot = s.rot + s.drift * t * 0.6;
      const ring = [];
      for (let j = 0; j < s.shape.length; j += 1) {
        const th = (j / s.shape.length) * TAU + rot;
        // stretched along the direction of travel â€” a splash, not a dot
        const u = Math.cos(th) * s.shape[j] * size;
        const v = Math.sin(th) * s.shape[j] * size * 0.72;
        ring.push([cx + Math.cos(ang) * u - Math.sin(ang) * v, cy + Math.sin(ang) * u + Math.cos(ang) * v]);
      }
      d += smoothClosedPath(ring);
    }
    return d;
  }

  return { pathAt, x, y, maxR, width: g.w, height: g.h };
}

/* ---------------------------------------------------------------- keyframes */

function keyframes(name, blot, frames, timeline = (p) => p) {
  let out = `@keyframes ${name}{`;
  for (let i = 0; i < frames; i += 1) {
    const p = i / (frames - 1);
    out += `${Math.round(timeline(p) * 1000) / 10}%{clip-path:path('${blot.pathAt(p)}')}`;
  }
  return `${out}}`;
}

let styleEl = null;
let running = false;

function useStyle(css) {
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.dataset.inkTheme = '';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = css;
}

function clearStyle() {
  if (styleEl) {
    styleEl.remove();
    styleEl = null;
  }
}

/* --------------------------------------------------------------- committing */

function commit(next, apply) {
  const root = document.documentElement;
  if (root.dataset.theme !== next) root.dataset.theme = next;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', next === 'dark' ? '#1a0e18' : '#4A1D3F');
  apply?.();
}

/* ------------------------------------------------------------------- public */

/**
 * Swaps the colour mode with the ink animation.
 * @param {object}   opts
 * @param {'light'|'dark'} opts.next   mode to switch to
 * @param {{x:number,y:number}} [opts.origin]  screen point the ink pours from
 * @param {() => void} opts.apply      commits the framework state
 * @param {number}  [opts.duration]
 */
export function inkSwitchTheme({ next, origin, apply, duration = DURATION }) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (running) return;
  if (reduce) {
    commit(next, apply);
    return;
  }

  const blot = createInkBlot(origin);
  running = true;

  if (typeof document.startViewTransition !== 'function') {
    runVeil({ next, apply, blot, duration });
    return;
  }

  const id = `ink-vt-${Date.now().toString(36)}`;
  useStyle(
    `${keyframes(id, blot, FRAMES)}` +
      `::view-transition-new(root){animation:${id} ${duration}ms linear both;}`,
  );

  let vt;
  try {
    vt = document.startViewTransition(() => commit(next, apply));
  } catch {
    // another transition is already in flight â€” degrade to an instant swap
    clearStyle();
    running = false;
    commit(next, apply);
    return;
  }
  vt.finished
    .catch(() => {})
    .finally(() => {
      running = false;
      clearStyle();
    });
}

/* Fallback for browsers without View Transitions: a veil clipped to the same
   blot floods the page with the target background, the mode flips underneath,
   then the veil fades away. */
function runVeil({ next, apply, blot, duration }) {
  const id = `ink-veil-${Date.now().toString(36)}`;
  const clipMs = Math.round(duration * 0.8);
  const veil = document.createElement('div');

  useStyle(keyframes(id, blot, FRAMES, (p) => Math.min(1, p / 0.8)));
  veil.className = 'ink-veil';
  veil.setAttribute('aria-hidden', 'true');
  veil.style.background = PAGE_BG[next] || PAGE_BG.light;
  veil.style.animation = `${id} ${clipMs}ms linear both, ink-veil-fade ${FADE}ms ease-out ${clipMs - 60}ms both`;
  document.body.appendChild(veil);

  const commitAt = clipMs - 40;
  window.setTimeout(() => commit(next, apply), commitAt);
  window.setTimeout(() => {
    veil.remove();
    clearStyle();
    running = false;
  }, commitAt + FADE + 60);
}

