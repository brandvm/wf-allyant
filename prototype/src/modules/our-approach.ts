// Our Approach: the Method band (oa-band), We Think Like Owners (oa-owners),
// the route through every project (oa-route); the hero's entrance and the
// stacking photo cards are here.
import { gsap, reducedMotion } from './gsap';
import { initOaBand } from './oa-band';
import { initOaOwners } from './oa-owners';
import { initOaRoute } from './oa-route';
import { pageArrival } from './page-arrival';

/** Load: chip, title, text and button rise in; skipped after a transition. */
function initHeroIntro() {
  const hero = document.querySelector<HTMLElement>('[data-oa-hero]');
  if (!hero || reducedMotion() || pageArrival.swapped || scrollY > 10) return;
  const parts = Array.from(hero.children).flatMap((el) => (el.querySelector('h1') ? Array.from(el.children) : [el]));
  gsap.from(parts, { y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', clearProps: 'all' });
}

/** [data-oa-stack]: sticky cards; each shrinks a little as the next covers it. */
function initStack() {
  const stack = document.querySelector<HTMLElement>('[data-oa-stack]');
  if (!stack || reducedMotion()) return;
  const items = Array.from(stack.querySelectorAll<HTMLElement>('[data-oa-stack-item]'));
  gsap.matchMedia().add('(min-width: 992px)', () => {
    items.slice(0, -1).forEach((item, i) => {
      const card = item.querySelector('[data-oa-stack-card]');
      // From the moment the next card touches this one until the last is in.
      gsap.to(card, {
        scale: 1 - (items.length - 1 - i) * 0.04, ease: 'none',
        scrollTrigger: { trigger: items[i + 1], start: 'top bottom', endTrigger: stack, end: 'bottom 70%', scrub: true },
      });
    });
  });
}

export function initOurApproach() {
  initHeroIntro();
  initStack();
  initOaBand();
  initOaOwners();
  initOaRoute();
}
