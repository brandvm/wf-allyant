// The two Home sliders. services: a native sideways strip with drag, arrows
// and a progress line. featured: a centred loop with drag, arrows, keys, a
// cursor bubble and photos that move in parallax.
import { gsap, reducedMotion } from './gsap';

const DRAG_MIN = 6;

export function initServices() {
  const root = document.querySelector<HTMLElement>('[data-services]');
  const strip = root?.querySelector<HTMLElement>('[data-services-strip]');
  if (!root || !strip) return;
  const fill = root.querySelector<HTMLElement>('[data-services-fill]');
  const prev = root.querySelector<HTMLButtonElement>('[data-services-prev]');
  const next = root.querySelector<HTMLButtonElement>('[data-services-next]');
  const update = () => {
    const max = strip.scrollWidth - strip.clientWidth;
    const share = strip.clientWidth / strip.scrollWidth;
    const p = max > 0 ? strip.scrollLeft / max : 0;
    if (fill) fill.style.transform = `translateX(${p * (1 - share) * 100}%) scaleX(${share})`;
    prev?.toggleAttribute('disabled', p < 0.005);
    next?.toggleAttribute('disabled', p > 0.995);
    [prev, next].forEach((b) => b && (b.style.opacity = b.disabled ? '0.35' : ''));
  };
  const step = (dir: number) => {
    const cards = strip.children;
    const w = (cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft;
    strip.scrollTo({ left: (Math.round(strip.scrollLeft / w) + dir) * w, behavior: reducedMotion() ? 'auto' : 'smooth' });
  };
  prev?.addEventListener('click', () => step(-1));
  next?.addEventListener('click', () => step(1));
  strip.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);

  let from: { x: number; left: number } | null = null;
  let dragged = false;
  strip.addEventListener('dragstart', (e) => e.preventDefault());
  strip.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button) return;
    from = { x: e.clientX, left: strip.scrollLeft };
    dragged = false;
  });
  addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from.x;
    if (Math.abs(dx) > DRAG_MIN) { dragged = true; strip.setAttribute('data-services-drag', ''); }
    if (dragged) strip.scrollLeft = from.left - dx;
  });
  addEventListener('pointerup', () => { from = null; strip.removeAttribute('data-services-drag'); });
  strip.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  update();
}

export function initFeaturedSlider() {
  const root = document.querySelector<HTMLElement>('[data-featured]');
  const track = root?.querySelector<HTMLElement>('[data-featured-track]');
  if (!root || !track) return;
  const cards = Array.from(track.querySelectorAll<HTMLElement>('[data-featured-card]'));
  const imgs = cards.map((c) => c.querySelector<HTMLElement>('[data-featured-img]'));
  const fill = root.querySelector<HTMLElement>('[data-featured-fill]');
  const cursor = track.querySelector<HTMLElement>('[data-featured-cursor]');
  const n = cards.length;
  if (n < 2) return;
  let pos = 0; // in cards, unbounded
  let target = 0;
  let w = 1;
  const measure = () => { w = cards[0].offsetWidth + parseFloat(getComputedStyle(track).fontSize); draw(); };

  function draw() {
    cards.forEach((card, i) => {
      const d = ((((i - pos + n / 2) % n) + n) % n) - n / 2; // −n/2 … n/2 from the centre
      card.style.transform = `translate3d(${d * w}px,0,0)`;
      card.style.opacity = String(1 - Math.min(1, Math.abs(d)) * 0.4);
      const off = Math.abs(d) > 0.5;
      card.setAttribute('aria-hidden', String(off));
      if (imgs[i]) imgs[i]!.style.transform = `translate3d(${gsap.utils.clamp(-1, 1, d) * -7}%,0,0)`;
    });
    if (fill) {
      const at = (((pos % n) + n) % n) / n;
      // A window one project wide that travels round the line.
      fill.style.transform = `translateX(${at * 100}%) scaleX(${1 / n})`;
    }
  }
  const go = (to: number) => { target = to; if (reducedMotion()) { pos = to; draw(); } };
  gsap.ticker.add((_t, ms) => {
    if (Math.abs(target - pos) < 0.0005) return;
    pos += (target - pos) * (1 - Math.exp(-ms / 130));
    draw();
  });
  root.querySelector('[data-featured-prev]')?.addEventListener('click', () => go(Math.round(target) - 1));
  root.querySelector('[data-featured-next]')?.addEventListener('click', () => go(Math.round(target) + 1));
  track.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(Math.round(target) + (e.key === 'ArrowRight' ? 1 : -1));
  });

  let from: { x: number; y: number; at: number; t: number } | null = null;
  let dragged = false;
  track.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    from = { x: e.clientX, y: e.clientY, at: target, t: performance.now() };
    dragged = false;
  });
  addEventListener('pointermove', (e) => {
    if (!from) return;
    const dx = e.clientX - from.x;
    if (!dragged && Math.abs(dx) > DRAG_MIN) { dragged = true; track.setAttribute('data-featured-drag', ''); }
    if (dragged) target = from.at - dx / w;
  });
  const end = (e: PointerEvent) => {
    if (!from) return;
    const dx = e.clientX - from.x;
    if (dragged) {
      const flick = performance.now() - from.t < 300 && Math.abs(dx) > 30;
      go(flick ? Math.round(from.at) - Math.sign(dx) : Math.round(target));
    } else if (e.type === 'pointerup' && e.target instanceof Element) {
      const i = cards.findIndex((c) => c.contains(e.target as Element));
      const r = i >= 0 ? cards[i].getBoundingClientRect() : null;
      const mid = innerWidth / 2;
      if (r && (r.left > mid || r.right < mid)) go(Math.round(target) + (r.left > mid ? 1 : -1));
    }
    from = null;
    track.removeAttribute('data-featured-drag');
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  // Moved with the CSS translate property: GSAP transforms would swallow the
  // bubble's CSS scale (GOTCHAS).
  if (cursor && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const p = { x: 0, y: 0 };
    const move = () => (cursor.style.translate = `${p.x}px ${p.y}px`);
    const qx = gsap.quickTo(p, 'x', { duration: 0.4, ease: 'power3', onUpdate: move });
    const qy = gsap.quickTo(p, 'y', { duration: 0.4, ease: 'power3', onUpdate: move });
    track.addEventListener('pointerenter', (e) => {
      const r = track.getBoundingClientRect();
      qx(e.clientX - r.left, e.clientX - r.left); qy(e.clientY - r.top, e.clientY - r.top);
      track.setAttribute('data-featured-hover', '');
    });
    track.addEventListener('pointermove', (e) => { const r = track.getBoundingClientRect(); qx(e.clientX - r.left); qy(e.clientY - r.top); });
    track.addEventListener('pointerleave', () => track.removeAttribute('data-featured-hover'));
  }
  addEventListener('resize', measure);
  measure();
}
