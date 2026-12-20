// [data-oa-band]: the Allyant Method band. From 768 px it opens from its
// rounded box to the whole screen (--oa-open, drawn by the CSS), then stays
// pinned while its six stages become current one after another: the line
// fills to each dot and the stage's photo fades in, settling from 1.12 to 1.
// Phones: not pinned, the stages follow the scroll. Reduced motion: at rest.
import { gsap, reducedMotion } from './gsap';

export function initOaBand() {
  const root = document.querySelector<HTMLElement>('[data-oa-band]');
  const stage = root?.querySelector<HTMLElement>('[data-oa-band-stage]');
  const track = root?.querySelector<HTMLElement>('[data-oa-band-track]');
  const fill = root?.querySelector<HTMLElement>('[data-oa-band-fill]');
  if (!root || !stage || !track || !fill || reducedMotion()) return;
  const all = (n: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-oa-band-${n}]`));
  const dots = all('dot');
  const names = all('name');
  const imgs = all('img');
  const last = dots.length - 1;
  const clamp = gsap.utils.clamp(0, 1);
  const state = { at: 0 };
  let centres: number[] = [];
  let current = 0;

  // Where each dot sits on the track (0–1), measured with the band open.
  const measure = () => {
    const t = track.getBoundingClientRect();
    centres = dots.map((d) => {
      const r = d.getBoundingClientRect();
      return (r.left + r.width / 2 - t.left) / t.width;
    });
  };
  const draw = () => {
    const i = Math.min(last, Math.floor(state.at));
    const f = state.at - i;
    if (centres.length) fill.style.transform = `scaleX(${gsap.utils.interpolate(centres[i], centres[Math.min(last, i + 1)], f)})`;
    // Current only once the line has reached its dot.
    const now = Math.min(last, Math.floor(state.at + 0.001));
    if (now !== current) {
      current = now;
      dots.forEach((d, n) => d.classList.toggle('is-active', n === now));
      names.forEach((d, n) => d.classList.toggle('is-active', n === now));
    }
    imgs.forEach((img, n) => {
      if (!n) return;
      img.style.opacity = String(clamp((state.at - (n - 0.4)) / 0.4));
      img.style.transform = `scale(${1.12 - 0.12 * clamp((state.at - (n - 0.4)) / 1.2)})`;
    });
  };

  const mm = gsap.matchMedia();
  mm.add('(min-width: 768px)', () => {
    gsap.fromTo(stage, { '--oa-open': 0 }, {
      '--oa-open': 1, ease: 'none',
      scrollTrigger: { trigger: root, start: 'clamp(top 67%)', end: 'top top', scrub: true },
      onUpdate: () => { measure(); draw(); },
    });
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: root, start: 'top top', end: () => `+=${innerHeight * last * 0.55}`, pin: stage, pinSpacing: true, scrub: true, invalidateOnRefresh: true, onRefresh: () => { measure(); draw(); } },
    });
    tl.to({}, { duration: 0.25 })
      .fromTo(state, { at: 0 }, { at: last, duration: last, onUpdate: draw })
      .to({}, { duration: 0.45 });
  });
  mm.add('(max-width: 767px)', () => {
    gsap.fromTo(state, { at: 0 }, { at: last, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: stage, start: 'top 40%', end: 'bottom 45%', scrub: true } });
  });
}
