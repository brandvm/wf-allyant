// A field of square dots drawn live over a still image (no library, WebGL).
//   <img data-dot-field="7.5">        a dotted landscape: a drifting ridge
//                                     that thickens downwards
//   <img data-dot-field-image="4.2">  the image itself redrawn in dots
//   data-dot-field-movers             orange markers that travel: one route per
//     "x y, x y, …", routes parted by ";", in shares of the image's box; the
//     picture's own orange markers are then drawn as road
// The value is the dot pitch in px at 1440. The pointer lights the dots
// under it, a click sends a ripple out. The canvas copies the image's box
// and opacity; the image stays as the fallback (no WebGL, Save-Data, a weak
// machine or a software renderer). Reduced motion: one still frame.
import { gsap, reducedMotion } from './gsap';

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uPitch, uTime, uImage; uniform vec2 uPointer; uniform float uHover;
uniform vec3 uRipple; uniform sampler2D uTex; uniform vec2 uGrid; uniform vec2 uMovers[8]; uniform float uMoving, uAlpha;
// No sin(): it lights stray cells on some GPUs at small pitches.
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1+7.)*.3 + noise(p*4.3+3.)*.15; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(px / uPitch);
  vec2 at = (cell + .5) * uPitch;
  vec2 uv = at / uRes;
  float k = uRes.x / uRes.y;
  float near = uHover * smoothstep(.16, 0., distance(uv * vec2(k, 1.), uPointer * vec2(k, 1.)) / max(1., k * .6));
  float r = distance(uv * vec2(k, 1.), uRipple.xy * vec2(k, 1.));
  float ring = smoothstep(.07, 0., abs(r - uRipple.z * .9)) * smoothstep(1.6, 0., uRipple.z) * step(.001, uRipple.z);
  float seed = hash(cell);
  vec3 ink = vec3(.36, .36, .34); vec3 hot = vec3(.949, .349, .169);
  float a = 0.; vec3 col = ink; float size = .5;
  if (uImage > .5) {
    // One texel per cell: darkness in r, the picture's own markers in g.
    vec4 t = texture2D(uTex, (cell + .5) / uGrid);
    float dark = t.r;
    bool own = t.g > .5;
    float band = smoothstep(.12, 0., abs(fract(uv.x * .6 + uv.y * .4 - uTime * .035) - .5));
    a = dark * (.8 + .5 * band);
    col = own ? hot : mix(ink, vec3(.055), .35);
    if (own && uMoving > .5) { a = .3; col = mix(ink, vec3(.055), .35); }
    else if (own) a = 1.;
    a *= uAlpha;
    for (int i = 0; i < 8; i++) {
      if (float(i) >= uMoving) break;
      if (distance(at, uMovers[i] * uRes) < uPitch * 2.6) { a = 1.; col = hot; }
    }
    float blink = step(.9975, seed) * step(.1, a) * smoothstep(.2, 1., .5 + .5 * cos(uTime * 1.4 + seed * 900.));
    col = mix(col, hot, max(blink, max(near, ring) * step(.08, a)));
    a = max(a, blink);
    size = .62;
  } else {
    float x = uv.x * k * .5;
    float lift = near * .14 + ring * .05;
    float front = .46 + .3 * smoothstep(.24, .74, fbm(vec2(x * 2.4 + uTime * .02, uTime * .03))) - lift;
    float back = .3 + .24 * smoothstep(.2, .78, fbm(vec2(x * 3.4 - uTime * .014 + 40., uTime * .02))) - lift * .6;
    float d = uv.y - front;
    float f = uv.y - back;
    float shade = .8 + .4 * fbm(vec2(x * 5. + uTime * .03, uv.y * 6. - uTime * .05));
    // Front land: solid below a crisp edge, with a few holes, fading down.
    float land = step(seed * .02, d) * step(.035, hash(cell + 9.)) * mix(.62, .3, smoothstep(0., .3, d)) * shade;
    // Land behind: thinner, half the dots missing.
    float far = step(seed * .05, f) * step(seed, .68) * .3;
    float density = max(land, far * step(d, 0.));
    a = density * smoothstep(1., .8, uv.y);
    float on = step(.01, a);
    float blink = step(.9962, seed) * step(0., f) * smoothstep(.22, -.02, d) * smoothstep(.15, 1., .5 + .5 * cos(uTime * 1.1 + seed * 700.));
    col = mix(col, hot, clamp(max(blink, on * max(near * .9, ring)), 0., 1.));
    a = max(max(a, on * max(near, ring) * .7), blink);
    size = .42 + blink * .25;
  }
  // A square dot on whole device pixels.
  float s = max(1., floor(uPitch * size + .5));
  vec2 in_ = px - cell * uPitch - floor((uPitch - s) * .5);
  float box = step(0., in_.x) * step(0., in_.y) * step(in_.x, s) * step(in_.y, s);
  a = clamp(a, 0., 1.) * box;
  gl_FragColor = vec4(col * a, a);
}`;

type Nav = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

function weakMachine() {
  const n = navigator as Nav;
  return n.connection?.saveData === true || (n.deviceMemory ?? 8) <= 4 || (n.hardwareConcurrency ?? 8) <= 4;
}

function context(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  return /swiftshader|llvmpipe|software/i.test(name) && !location.search.includes('dots') ? null : gl;
}

/** The picture averaged to one pixel per dot, as darkness against its own
 *  ground (r, 0–255) and its orange markers (g). Reading single pixels of a
 *  picture that is itself dotted would miss most of it. */
function readCells(img: HTMLImageElement, cols: number, rows: number, overX: number, overY: number) {
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  const w = cols / overX;
  const h = rows / overY;
  const fill = getComputedStyle(img).objectFit === 'fill';
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = fill ? w : img.naturalWidth * s;
  const dh = fill ? h : img.naturalHeight * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const data = ctx.getImageData(0, 0, cols, rows);
  const px = data.data;
  const lum: number[] = [];
  for (let i = 0; i < px.length; i += 4) lum.push((255 - (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114)) * (px[i + 3] / 255));
  const sorted = [...lum].sort((a, b) => a - b);
  const ground = sorted[Math.floor(sorted.length * 0.4)];
  const full = Math.max(ground + 8, sorted[Math.floor(sorted.length * 0.985)]);
  for (let n = 0; n < lum.length; n++) {
    const i = n * 4;
    const own = px[i + 3] > 128 && px[i] - px[i + 2] > 45 && px[i] > 150;
    const x = n % cols;
    const y = Math.floor(n / cols);
    const edge = x < 1 || y < 1 || x > cols - 3 || y > rows - 3; // exports have dark edges
    px[i] = edge ? 0 : Math.max(0, Math.min(1, (lum[n] - ground - 2) / (full - ground))) ** 0.8 * 255;
    px[i + 1] = own ? 255 : 0;
    px[i + 2] = 0;
    px[i + 3] = 255;
  }
  return data;
}

type Route = { x: number; y: number; at: number }[];

function readRoutes(text = ''): Route[] {
  return text.split(';').slice(0, 8).flatMap((part) => {
    const pts = part.split(',').map((p) => p.trim().split(/\s+/).map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite));
    if (pts.length < 2) return [];
    let at = 0;
    return [pts.map(([x, y], i) => ({ x, y, at: (at += i ? Math.hypot((x - pts[i - 1][0]) * 2, y - pts[i - 1][1]) : 0) }))];
  });
}

/** Where a marker is after travelling `d`, to the end of its route and back. */
function along(route: Route, d: number): [number, number] {
  const total = route[route.length - 1].at;
  const there = d % (total * 2);
  const s = there > total ? total * 2 - there : there;
  const i = Math.max(1, route.findIndex((p) => p.at >= s));
  const a = route[i - 1];
  const b = route[i];
  const k = (s - a.at) / (b.at - a.at || 1);
  return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k];
}

function start(img: HTMLImageElement): (() => void) | void {
  const asImage = img.hasAttribute('data-dot-field-image');
  const pitch = parseFloat(img.dataset.dotFieldImage ?? img.dataset.dotField ?? '') || 7.5;
  const canvas = document.createElement('canvas');
  const gl = context(canvas);
  if (!gl) return;
  const shader = (type: number, code: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const spot = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(spot);
  gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(program, n);
  const at = { res: u('uRes'), pitch: u('uPitch'), time: u('uTime'), image: u('uImage'), pointer: u('uPointer'), hover: u('uHover'), ripple: u('uRipple'), grid: u('uGrid'), movers: u('uMovers'), moving: u('uMoving'), alpha: u('uAlpha') };

  if (asImage) {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }

  // Same box as the image: its class places both.
  canvas.className = img.className;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-dot-field-canvas', '');
  img.after(canvas);
  img.setAttribute('data-dot-field-on', '');

  // The picture's opacity goes on its dots, so the markers stay at full strength.
  if (asImage) {
    gl.uniform1f(at.alpha, parseFloat(getComputedStyle(canvas).opacity) || 1);
    canvas.style.opacity = '1';
  }
  const routes = readRoutes(img.dataset.dotFieldMovers);
  gl.uniform1f(at.moving, routes.length);

  const state = { hover: 0, ripple: 0, x: 0.5, y: 0.5, rx: 0.5, ry: 0.5, seen: false, t: 0 };
  const draw = () => {
    gl.uniform1f(at.time, state.t);
    gl.uniform2f(at.pointer, state.x, state.y);
    gl.uniform1f(at.hover, state.hover);
    gl.uniform3f(at.ripple, state.rx, state.ry, state.ripple);
    if (routes.length) gl.uniform2fv(at.movers, routes.flatMap((r, i) => along(r, state.t * 0.022 + 0.23 + i * 0.37)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const size = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.res, canvas.width, canvas.height);
    const em = parseFloat(getComputedStyle(document.body).fontSize) / 16;
    const cell = Math.max(2, Math.round(pitch * em * dpr));
    gl.uniform1f(at.pitch, cell);
    gl.uniform1f(at.image, asImage ? 1 : 0);
    if (asImage) {
      const cols = Math.ceil(canvas.width / cell);
      const rows = Math.ceil(canvas.height / cell);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, readCells(img, cols, rows, (cols * cell) / canvas.width, (rows * cell) / canvas.height));
      gl.uniform2f(at.grid, cols, rows);
    }
    draw();
  };
  // Its own clean-up: an image that loads late starts after pages.ts has
  // stopped recording.
  const resize = new ResizeObserver(size);
  resize.observe(canvas);
  size();
  const stop = () => {
    resize.disconnect();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  };
  if (reducedMotion()) return stop;

  const eye = new IntersectionObserver(([e]) => (state.seen = e.isIntersecting));
  eye.observe(canvas);
  const tick = (_t: number, ms: number) => {
    if (!state.seen || document.hidden) return;
    state.t += Math.min(ms, 60) / 1000;
    draw();
  };
  gsap.ticker.add(tick);

  // Listens on the section, so content over the field doesn't block it.
  const host = img.closest<HTMLElement>('section') ?? canvas.parentElement!;
  const where = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    host.addEventListener('pointermove', (e) => {
      const p = where(e);
      const inside = p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
      gsap.to(state, { hover: inside ? 1 : 0, duration: 0.5, overwrite: 'auto' });
      if (inside) gsap.to(state, { x: p.x, y: p.y, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
    });
    host.addEventListener('pointerleave', () => gsap.to(state, { hover: 0, duration: 0.6, overwrite: 'auto' }));
  }
  host.addEventListener('click', (e) => {
    const p = where(e);
    if ((e.target as Element).closest('a, button, input') || p.y < 0 || p.y > 1) return;
    Object.assign(state, { rx: p.x, ry: p.y, ripple: 0.001 });
    gsap.to(state, { ripple: 1.6, duration: 2.2, ease: 'power1.out', overwrite: 'auto', onComplete: () => { state.ripple = 0; } });
  });
  return () => {
    gsap.ticker.remove(tick);
    eye.disconnect();
    gsap.killTweensOf(state);
    stop();
  };
}

export function initDotField() {
  if (weakMachine()) return;
  const stops: (() => void)[] = [];
  let gone = false;
  document.querySelectorAll<HTMLImageElement>('img[data-dot-field], img[data-dot-field-image]').forEach((img) => {
    const go = () => {
      const stop = gone ? undefined : start(img);
      if (stop) stops.push(stop);
    };
    if (img.complete && img.naturalWidth) go();
    else {
      img.loading = 'eager';
      img.addEventListener('load', go, { once: true });
    }
  });
  return () => {
    gone = true;
    stops.forEach((s) => s());
  };
}
