// [data-oa-owners]: We Think Like Owners. From 768 px it is pinned and the
// points show one at a time, each with its photo, while the orange mark
// slides down the rail. Phones and reduced motion: every point in the flow.
import { gsap, reducedMotion } from './gsap';

export function initOaOwners() {
  const root = document.querySelector<HTMLElement>('[data-oa-owners]');
  const stage = root?.querySelector<HTMLElement>('[data-oa-owners-stage]');
  const mark = root?.querySelector<HTMLElement>('[data-oa-owners-mark]');
  if (!root || !stage || !mark || reducedMotion()) return;
  const points = Array.from(root.querySelectorAll<HTMLElement>('[data-oa-owners-point]'));
  const imgs = Array.from(root.querySelectorAll<HTMLElement>('[data-oa-owners-img]'));
  if (points.length < 2) return;
  const show = (i: number) => [points, imgs].forEach((set) => set.forEach((el, n) => el.classList.toggle('is-active', n === i)));

  gsap.matchMedia().add('(min-width: 768px)', () => {
    root.setAttribute('data-oa-owners-ready', '');
    show(0);
    const travel = () => (mark.parentElement?.offsetHeight ?? 0) - mark.offsetHeight;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: stage,
        start: 'center center',
        end: () => `+=${innerHeight * points.length * 0.5}`,
        pin: stage,
        pinSpacing: true,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => show(Math.min(points.length - 1, Math.floor(self.progress * points.length))),
      },
    });
    tl.to({}, { duration: 0.2 }).fromTo(mark, { y: 0 }, { y: travel, duration: 0.6 }).to({}, { duration: 0.2 });
    return () => {
      root.removeAttribute('data-oa-owners-ready');
      points.forEach((el) => el.classList.remove('is-active'));
    };
  });
}
