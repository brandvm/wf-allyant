// [data-co-why]: pinned from 992 px, its points show one at a time while the
// orange mark slides down the rail; each point has a photo that crossfades in
// and zooms out. Below 992, on low screens and with reduced motion the
// points stay a list (CSS).
import { gsap } from './gsap';

export function initCoWhy() {
  const root = document.querySelector<HTMLElement>('[data-co-why]');
  if (!root) return;
  const all = (n: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-co-why-${n}]`));
  const points = all('point');
  const imgs = all('img');
  const mark = all('mark')[0];
  if (points.length < 2 || !mark) return;

  gsap.matchMedia().add('(min-width: 992px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)', () => {
    root.setAttribute('data-co-why-live', '');
    const last = points.length - 1;
    const slide = (i: number) => ((mark.parentElement!.offsetHeight - mark.offsetHeight) * i) / last;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: root, start: 'center center', end: () => `+=${innerHeight * 0.8 * points.length}`, pin: true, pinSpacing: true, scrub: 0.4, invalidateOnRefresh: true },
    });
    // One unit of the timeline per point; the change sits around each join.
    points.forEach((point, i) => {
      const img = imgs[i];
      if (img) tl.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.2 }, Math.max(0, i - 0.2));
      if (!i) return;
      tl.to(points[i - 1], { autoAlpha: 0, y: -24, duration: 0.18, ease: 'power2.in' }, i - 0.2);
      tl.fromTo(point, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out' }, i - 0.02);
      tl.to(mark, { y: () => slide(i), duration: 0.4, ease: 'power2.inOut' }, i - 0.2);
      if (img) tl.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.3 }, i - 0.15);
    });
    tl.to({}, { duration: Math.max(0.01, points.length - tl.duration()) });
    return () => root.removeAttribute('data-co-why-live');
  });
}
