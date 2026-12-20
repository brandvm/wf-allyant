// [data-model]: the photo card opens to the whole screen, then its points
// move up one at a time (100 / 60 / 40 / 20 %) while the photo crossfades.
// Reduced motion: not pinned, every point shown.
import { gsap, reducedMotion } from './gsap';

export function initModelScroll() {
  const root = document.querySelector<HTMLElement>('[data-model]');
  const stage = root?.querySelector<HTMLElement>('[data-model-stage]');
  const list = root?.querySelector<HTMLElement>('[data-model-list]');
  if (!root || !stage || !list) return;
  const items = Array.from(list.querySelectorAll<HTMLElement>('[data-model-item]'));
  const imgs = Array.from(root.querySelectorAll<HTMLElement>('[data-model-img]'));
  if (reducedMotion()) {
    stage.style.height = 'auto';
    stage.style.minHeight = '100svh';
    stage.style.paddingTop = '8em';
    return;
  }
  stage.setAttribute('data-model-ready', '');
  const last = items.length - 1;
  const state = { at: 0 };
  const levels = [1, 0.6, 0.4, 0.2, 0.2];
  const draw = () => {
    const i = Math.floor(state.at);
    const f = state.at - i;
    const y = gsap.utils.interpolate(items[i].offsetTop, items[Math.min(last, i + 1)].offsetTop, f);
    gsap.set(list, { y: -y });
    items.forEach((el, n) => {
      const d = n - state.at;
      const o = d < 0 ? Math.max(0, 1 + d * 1.4) : gsap.utils.interpolate(levels[Math.min(4, Math.floor(d))], levels[Math.min(4, Math.floor(d) + 1)], d % 1);
      // On the item itself, never on the list: a faded parent kills the glass.
      el.style.opacity = String(o);
      el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
    });
  };
  draw();
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: root, start: 'top top', end: () => `+=${innerHeight * (0.5 + items.length * 0.4)}`, pin: stage, pinSpacing: true, scrub: true, invalidateOnRefresh: true, onRefresh: draw },
  });
  gsap.fromTo(stage, { clipPath: () => { stage.style.clipPath = ''; return getComputedStyle(stage).clipPath; } }, { clipPath: 'inset(0px 0px round 0px)', ease: 'none', scrollTrigger: { trigger: root, start: 'top 70%', end: 'top top', scrub: true, invalidateOnRefresh: true } });
  gsap.fromTo(imgs[0], { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'top top', scrub: true } });
  tl.to({}, { duration: 0.3 }).to(state, { at: last, duration: last, onUpdate: draw }, 0.3);
  imgs.slice(1).forEach((img, n) => {
    const at = 0.3 + (last * (n + 1)) / imgs.length - 0.3;
    tl.to(img, { opacity: 1, duration: 0.6 }, at).fromTo(img, { scale: 1.12 }, { scale: 1, duration: 2 }, at);
  });
  tl.to({}, { duration: 0.4 });
}
