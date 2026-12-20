// The small scroll effects, each a no-op without its markup:
// wave-text, parallax, stagger-scroll, title-pill, logo-marquee.
import { gsap, ScrollTrigger, SplitText, reducedMotion } from './gsap';

/** [data-wave-text]: letters fill from ink 20 % through orange to their own colour. */
export function initWaveText() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-wave-text]').forEach((el) => {
    SplitText.create(el, {
      type: 'words,chars',
      autoSplit: true,
      onSplit: (split) => {
        const own = split.chars.map((c) => getComputedStyle(c).color);
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 45%', scrub: true } });
        split.chars.forEach((c, i) => {
          tl.fromTo(c, { color: 'rgba(14, 15, 15, 0.2)' }, { color: 'rgb(242, 89, 43)', duration: 4, ease: 'none' }, i * 0.5);
          tl.to(c, { color: own[i], duration: 5, ease: 'none' }, i * 0.5 + 5);
        });
        return tl;
      },
    });
  });
}

const parallaxParts = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-parallax]')).flatMap((box) => {
    const img = box.querySelector<HTMLElement>('[data-parallax-target]');
    const travel = (parseFloat(box.dataset.parallax ?? '') || 0.06) * 100;
    return img ? [{ box, img, travel }] : [];
  });

/** [data-parallax="<travel>"]: its [data-parallax-target] moves slower than the page. */
export function initParallax() {
  if (reducedMotion()) return;
  parallaxParts(document).forEach(({ box, img, travel }) => {
    gsap.set(img, { scale: 1 + (travel * 2) / 100 });
    gsap.fromTo(img, { yPercent: -travel }, { yPercent: travel, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

/** The state initParallax will draw with the page at its top, for a page
 *  arriving by transition (called before it shows). */
export function prepareParallax(page: HTMLElement) {
  if (reducedMotion()) return;
  const top = page.getBoundingClientRect().top;
  parallaxParts(page).forEach(({ box, img, travel }) => {
    const r = box.getBoundingClientRect();
    const p = gsap.utils.clamp(0, 1, (innerHeight - (r.top - top)) / (innerHeight + r.height));
    gsap.set(img, { scale: 1 + (travel * 2) / 100, yPercent: -travel + p * 2 * travel });
  });
}

/** [data-stagger-scroll]: its items come in one after another as they appear. */
export function initStaggerScroll() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-stagger-scroll]').forEach((group) => {
    const items = Array.from(group.querySelectorAll<HTMLElement>('[data-stagger-item]')).filter((el) => el.getBoundingClientRect().top > innerHeight * 0.9);
    if (!items.length) return;
    const rules = items.flatMap((el) => Array.from(el.querySelectorAll<HTMLElement>('[data-stagger-rule]')));
    gsap.set(items, { opacity: 0, y: 32 });
    if (rules.length) gsap.set(rules, { scaleX: 0 });
    ScrollTrigger.batch(items, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', clearProps: 'opacity,transform' });
        const lines = (batch as HTMLElement[]).flatMap((el) => Array.from(el.querySelectorAll('[data-stagger-rule]')));
        if (lines.length) gsap.to(lines, { scaleX: 1, duration: 1, stagger: 0.08, ease: 'power3.inOut' });
      },
    });
  });
}

/** [data-title-pill]: the photo in a heading opens sideways with the scroll. */
export function initTitlePill() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-title-pill]').forEach((pill) => {
    const heading = pill.closest('h1, h2, h3') ?? pill;
    gsap.fromTo(pill, { width: '0em' }, { width: '1.9375em', ease: 'power1.out', scrollTrigger: { trigger: heading, start: 'top 90%', end: 'top 55%', scrub: true } });
  });
}

/** [data-logo-marquee]: an endless row whose speed and direction follow the scroll. */
export function initLogoMarquee() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-logo-marquee]').forEach((box) => {
    const row = box.querySelector<HTMLElement>('[data-logo-row]');
    if (!row) return;
    const width = row.offsetWidth;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;width:max-content;will-change:transform';
    row.before(wrap);
    wrap.append(row);
    for (let i = 0; i < Math.ceil(innerWidth / Math.max(1, width)) + 1; i++) {
      const copy = row.cloneNode(true) as HTMLElement;
      copy.setAttribute('aria-hidden', 'true');
      wrap.append(copy);
    }
    let x = 0;
    let dir = 1;
    let speed = 1;
    let seen = false;
    let y = scrollY;
    ScrollTrigger.create({ trigger: box, onToggle: (s) => (seen = s.isActive) });
    gsap.ticker.add((_t, ms) => {
      const moved = scrollY - y;
      y = scrollY;
      if (!seen) return;
      if (Math.abs(moved) > 1) dir = Math.sign(moved);
      const target = dir * (1 + Math.min(6, Math.abs(moved) * 0.15));
      speed += (target - speed) * 0.06;
      const w = row.offsetWidth;
      x = (((x + (speed * ms * 0.045)) % w) + w) % w;
      wrap.style.transform = `translate3d(${-x}px,0,0)`;
    });
  });
}
