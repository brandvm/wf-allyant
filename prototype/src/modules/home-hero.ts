// Home hero: pinned for 1.2 screens. The photo opens from its rounded frame
// to the whole screen and settles, the shade lifts, the text blurs away and
// the play button appears. Blur and fades go on each element itself, never on
// a parent: that would switch off the glass (GOTCHAS).
import { gsap, reducedMotion } from './gsap';
import { pageArrival } from './page-arrival';

export function initHomeHero() {
  const root = document.querySelector<HTMLElement>('[data-hero]');
  const get = (n: string) => root?.querySelector<HTMLElement>(`[data-hero-${n}]`);
  const stage = get('stage');
  const frame = get('frame');
  const img = get('img');
  const shade = get('shade');
  const content = get('content');
  const card = get('card');
  const play = get('play');
  if (!root || !stage || !frame || !img || !shade || !content || !card || !play) return;
  const heading = content.querySelector('h1')?.parentElement;
  const parts = Array.from(content.children).flatMap((el) => (el === heading ? Array.from(el.children) : [el])) as HTMLElement[];

  if (reducedMotion()) return;

  // Load: the heading parts rise and sharpen, the card fades in. Transform
  // and filter only; the scroll story owns opacity through its own timeline.
  if (scrollY < 10 && !pageArrival.swapped) {
    gsap.from(parts, { y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', clearProps: 'all' });
    gsap.from(card, { autoAlpha: 0, duration: 0.9, delay: 0.45, ease: 'power2.out', clearProps: 'all' });
  }

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root,
      start: 'top top',
      end: () => `+=${innerHeight * 1.2}`,
      pin: stage, // GSAP drops the spacing in a flex parent (Section) unless told
      pinSpacing: true,
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        // The photo is behind the nav only once it has opened.
        if (self.progress > 0.35) root.dataset.navTheme = 'dark';
        else delete root.dataset.navTheme;
      },
    },
  });
  tl.fromTo(frame, { clipPath: () => getComputedStyle(frame).clipPath }, { clipPath: 'inset(0px 0px 0px round 0px)', duration: 0.6, ease: 'power1.inOut' }, 0)
    .to(img, { scale: 1, duration: 1 }, 0)
    .to(shade, { opacity: 0.35, duration: 0.6 }, 0.15);
  parts.forEach((el, i) => {
    tl.fromTo(el, { y: 0, opacity: 1, filter: 'blur(0px)' }, { y: -60, opacity: 0, filter: 'blur(8px)', duration: 0.3, immediateRender: false }, 0.08 + i * 0.06);
  });
  tl.fromTo(card, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.25, immediateRender: false }, 0.12)
    .set(parts, { pointerEvents: 'none' }, 0.45)
    .fromTo(play, { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.2, ease: 'power2.out' }, 0.62)
    .to({}, { duration: 0.15 });
}
