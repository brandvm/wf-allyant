// [data-oa-route]: A Route Through Every Project, ten services as tabs.
// From 768 px: pinned, the scroll steps through them, the line under the
// current one fills and the row glides on; a click scrolls to its service.
// Phones: the tabs advance by themselves while on screen until one is
// picked. Reduced motion: plain tabs.
import { gsap, ScrollTrigger, reducedMotion } from './gsap';
import { lenis } from './smooth-scroll';

const SECONDS = 6;

export function initOaRoute() {
  const root = document.querySelector<HTMLElement>('[data-oa-route]');
  const get = (n: string) => root?.querySelector<HTMLElement>(`[data-oa-route-${n}]`);
  const stage = get('stage');
  const view = get('window');
  const row = get('row');
  if (!root || !stage || !view || !row) return;
  document.documentElement.classList.add('has-js');
  const all = (n: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-oa-route-${n}]`));
  const tabs = all('tab');
  const fills = all('fill');
  const panels = all('panel');
  const imgs = all('img');
  const count = tabs.length;
  if (count < 2) return;
  let current = -1;
  let choose: (i: number) => void = (i) => show(i);

  function show(i: number) {
    if (i === current) return;
    current = i;
    tabs.forEach((t, n) => {
      t.classList.toggle('is-active', n === i);
      t.setAttribute('aria-selected', String(n === i));
      t.tabIndex = n === i ? 0 : -1;
    });
    [panels, imgs].forEach((set) => set.forEach((el, n) => el.classList.toggle('is-active', n === i)));
    // Lazy photos wait out of sight: have the next one ready.
    const next = imgs[(i + 1) % count] as HTMLImageElement;
    next.loading = 'eager';
  }
  const fill = (at: number) => fills.forEach((el, n) => { el.style.transform = `scaleX(${gsap.utils.clamp(0, 1, at - n)})`; });
  // Only the row scrolls, never the page.
  const reveal = (i: number) => view.scrollTo({ left: tabs[i].offsetLeft - tabs[0].offsetLeft, behavior: reducedMotion() ? 'auto' : 'smooth' });

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => choose(i));
    t.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: count - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const n = (to + count) % count;
      choose(n);
      tabs[n].focus({ preventScroll: true });
    });
  });
  root.setAttribute('data-oa-route-ready', '');
  show(0);

  const plain = (i: number) => { show(i); fill(i + 1); reveal(i); };
  if (reducedMotion()) {
    choose = plain;
    fill(1);
    return;
  }

  const mm = gsap.matchMedia();
  mm.add('(min-width: 768px)', () => {
    const glide = gsap.parseEase('power2.inOut');
    const draw = (progress: number) => {
      const at = Math.min(count - 0.0001, progress * count);
      const i = Math.floor(at);
      const move = i === count - 1 ? 0 : glide(gsap.utils.clamp(0, 1, (at - i - 0.65) / 0.35));
      const x = tabs[i].offsetLeft + ((tabs[i + 1]?.offsetLeft ?? 0) - tabs[i].offsetLeft) * move - tabs[0].offsetLeft;
      row.style.transform = `translate3d(${-x}px,0,0)`;
      fill(i + gsap.utils.clamp(0, 1, (at - i) / 0.9));
      show(move > 0.5 ? i + 1 : i);
    };
    view.scrollLeft = 0;
    const st = ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: () => `+=${innerHeight * count * 0.4}`,
      pin: stage,
      pinSpacing: true,
      onUpdate: (self) => draw(self.progress),
      onRefresh: (self) => draw(self.progress),
    });
    choose = (i) => {
      const y = st.start + ((st.end - st.start) * (i + 0.12)) / count;
      if (lenis) lenis.scrollTo(y, { duration: 1 });
      else scrollTo({ top: y, behavior: 'smooth' });
    };
    return () => {
      row.style.transform = '';
      choose = plain;
    };
  });
  mm.add('(max-width: 767px)', () => {
    let stopped = false;
    const timer = gsap.to({}, {
      duration: SECONDS, ease: 'none', paused: true,
      onUpdate() { fill(current + this.progress()); },
      onComplete: () => { const n = (current + 1) % count; show(n); reveal(n); timer.restart(); },
    });
    choose = (i) => { stopped = true; timer.pause(); plain(i); };
    // A swipe along the row is a choice to look around: stop advancing.
    const halt = () => { stopped = true; timer.pause(); };
    view.addEventListener('touchmove', halt, { passive: true });
    ScrollTrigger.create({
      trigger: root, start: 'top 70%', end: 'bottom 30%',
      onToggle: (s) => {
        if (!s.isActive) { timer.pause(); stopped = false; }
        else if (!stopped) timer.play();
      },
    });
    return () => {
      view.removeEventListener('touchmove', halt);
      choose = plain;
    };
  });
}
