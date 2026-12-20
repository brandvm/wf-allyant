// [data-stage-tabs]: tabs that advance by themselves while on screen. The
// current tab fills from the left as its own timer (--stage-progress). A
// click or key stops it until the section leaves the screen.
import { gsap, ScrollTrigger, reducedMotion } from './gsap';

export function initStageTabs() {
  document.documentElement.classList.add('has-js');
  document.querySelectorAll<HTMLElement>('[data-stage-tabs]').forEach((root) => {
    const all = (n: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-stage-${n}]`));
    const tabs = all('tab');
    const panels = all('panel');
    const media = all('media');
    if (tabs.length < 2) return;
    const duration = parseFloat(root.dataset.stageDuration ?? '') || 7;
    let current = 0;
    let stopped = reducedMotion();
    let visible = false;
    const row = tabs[0].parentElement!;
    const timer = gsap.to({ p: 0 }, {
      p: 1, duration, ease: 'none', paused: true,
      onUpdate() { tabs[current].style.setProperty('--stage-progress', String(this.progress())); },
      onComplete: () => { show((current + 1) % tabs.length); timer.restart(); },
    });

    function show(i: number) {
      current = i;
      tabs.forEach((t, n) => {
        const on = n === i;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        t.style.setProperty('--stage-progress', on && !stopped ? '0' : '1');
        panels[n]?.setAttribute('data-stage-state', on ? 'active' : 'idle');
        media[n]?.classList.toggle('is-active', on);
      });
      // Only the row scrolls (phone), never the page.
      const t = tabs[i];
      row.scrollTo({ left: t.offsetLeft - (row.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
    }
    const pick = (i: number) => { stopped = true; timer.pause(0); show(i); };

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        const n = (to + tabs.length) % tabs.length;
        pick(n);
        tabs[n].focus({ preventScroll: true });
      });
    });
    root.setAttribute('data-stage-ready', '');
    show(0);
    ScrollTrigger.create({
      trigger: root, start: 'top 75%', end: 'bottom 25%',
      onToggle: (s) => {
        visible = s.isActive;
        if (!visible) { stopped = reducedMotion(); timer.pause(); }
        else if (!stopped) timer.play();
      },
    });
  });
}
