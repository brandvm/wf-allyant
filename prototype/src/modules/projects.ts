// Projects page. initFilters stands in for Finsweet Attributes List v2 (the
// markup carries its fs-list-* attributes) and Webflow's Dropdowns; the logo
// wall is ours. Each part is a no-op without its markup.
import { gsap, ScrollTrigger, reducedMotion } from './gsap';

const PAGE = 6;
const SWAP_EVERY = 2.4; // seconds

/** One [data-filter] menu open at a time; Escape and a click outside close it. */
function initMenus(form: HTMLElement) {
  const filters = Array.from(form.querySelectorAll<HTMLElement>('[data-filter]'));
  const toggle = (f: HTMLElement) => f.querySelector<HTMLButtonElement>('[data-filter-toggle]');
  const boxes = (f: HTMLElement) => Array.from(f.querySelectorAll<HTMLInputElement>('[data-filter-option]'));
  const isOpen = (f: HTMLElement) => f.hasAttribute('data-filter-open');
  const set = (current: HTMLElement | null) => filters.forEach((f) => {
    f.toggleAttribute('data-filter-open', f === current);
    toggle(f)?.setAttribute('aria-expanded', String(f === current));
  });

  filters.forEach((f) => {
    toggle(f)?.addEventListener('click', () => set(isOpen(f) ? null : f));
    f.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen(f)) {
        e.stopPropagation();
        set(null);
        toggle(f)?.focus();
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const list = boxes(f);
      const at = list.indexOf(document.activeElement as HTMLInputElement);
      if (!isOpen(f)) set(f);
      const last = list.length - 1;
      let to = at + (e.key === 'ArrowDown' ? 1 : -1);
      if (e.key === 'Home' || to > last) to = 0;
      else if (e.key === 'End' || to < 0) to = last;
      list[to]?.focus();
    });
    f.addEventListener('focusout', (e) => {
      if (e.relatedTarget instanceof Node && !f.contains(e.relatedTarget) && isOpen(f)) set(null);
    });
  });
  document.addEventListener('pointerdown', (e) => {
    if (!filters.some((f) => isOpen(f) && f.contains(e.target as Node))) set(null);
  });
}

function initFilters() {
  const root = document.querySelector<HTMLElement>('[data-projects]');
  const form = root?.querySelector<HTMLFormElement>('[data-filters]');
  if (!root || !form) return;
  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-project]'));
  const more = root.querySelector<HTMLElement>('[data-project-more]');
  const empty = root.querySelector<HTMLElement>('[data-project-empty]');
  const total = form.querySelector<HTMLElement>('[data-filter-total]');
  const noun = form.querySelector<HTMLElement>('[data-filter-noun]');
  const resets = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-filter-reset]'));
  const groups = Array.from(form.querySelectorAll<HTMLElement>('[data-filter]')).map((el) => {
    const label = el.querySelector<HTMLElement>('[data-filter-label]');
    return { el, label, name: label?.textContent ?? '', key: el.dataset.filter ?? '', boxes: Array.from(el.querySelectorAll<HTMLInputElement>('[data-filter-option]')) };
  });
  const value = (card: HTMLElement, key: string) => card.querySelector(`[fs-list-field="${key}"]`)?.textContent?.trim() ?? '';
  let limit = PAGE;

  const render = (animate: boolean) => {
    const before = new Set(cards.filter((c) => !c.hasAttribute('data-project-off')));
    const picked = groups.map((g) => ({ key: g.key, values: g.boxes.filter((b) => b.checked).map((b) => b.value) }));
    const matches = cards.filter((c) => picked.every((p) => !p.values.length || p.values.includes(value(c, p.key))));
    const shown = matches.slice(0, limit);
    cards.forEach((c) => c.toggleAttribute('data-project-off', !shown.includes(c)));
    groups.forEach((g, i) => {
      const count = picked[i].values.length;
      g.el.toggleAttribute('data-filter-on', count > 0);
      if (g.label) g.label.textContent = count ? `${g.name} (${count})` : g.name;
    });
    if (total) total.textContent = String(matches.length);
    if (noun) noun.textContent = matches.length === 1 ? 'project' : 'projects';
    more?.toggleAttribute('data-project-off', matches.length <= limit);
    empty?.toggleAttribute('data-project-on', !matches.length);
    const active = picked.some((p) => p.values.length);
    resets.forEach((r) => (r.disabled = !active));
    if (!animate) return shown;
    const fresh = shown.filter((c) => !before.has(c));
    // Cards still waiting for the scroll stagger would stay invisible.
    gsap.set(shown, { clearProps: 'opacity,transform' });
    if (fresh.length && !reducedMotion()) gsap.fromTo(fresh, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out', overwrite: true, clearProps: 'opacity,transform' });
    ScrollTrigger.refresh();
    return fresh;
  };

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', () => { limit = PAGE; render(true); });
  resets.forEach((r) => r.addEventListener('click', () => {
    groups.forEach((g) => g.boxes.forEach((b) => (b.checked = false)));
    limit = PAGE;
    render(true);
    // The button just got disabled or hidden: keep the keyboard in the bar.
    groups[0]?.el.querySelector<HTMLElement>('[data-filter-toggle]')?.focus({ preventScroll: true });
  }));
  more?.addEventListener('click', () => {
    limit += PAGE;
    render(true)[0]?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  });
  initMenus(form);
  render(false);
}

/** [data-logo-wall]: every few seconds a logo cross-fades into another tile.
 *  Where all tiles show, two logos trade places; on small screens, where CSS
 *  shows fewer tiles, a visible one gives way to one that is waiting. */
function initLogoWall() {
  const wall = document.querySelector<HTMLElement>('[data-logo-wall]');
  if (!wall || reducedMotion()) return;
  const slots = Array.from(wall.querySelectorAll<HTMLElement>('[data-logo-slot]'));
  if (slots.length < 4) return;
  wall.setAttribute('data-logo-live', '');
  let seen = false;
  let held = false;
  let next = 0;
  let recent: HTMLElement[] = [];
  ScrollTrigger.create({ trigger: wall, start: 'top 85%', end: 'bottom 15%', onToggle: (s) => (seen = s.isActive) });
  wall.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') held = true; });
  wall.addEventListener('pointerleave', () => (held = false));

  const bring = (slot: HTMLElement, logo: HTMLElement, delay: number) => {
    const old = slot.firstElementChild as HTMLElement;
    const copy = logo.cloneNode(true) as HTMLElement;
    if (copy instanceof HTMLImageElement) copy.loading = 'eager';
    slot.append(copy);
    gsap.to(old, { opacity: 0, filter: 'blur(6px)', duration: 0.6, delay, ease: 'power1.inOut', onComplete: () => old.remove() });
    gsap.fromTo(copy, { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.8, delay: delay + 0.15, ease: 'power1.inOut', clearProps: 'opacity,filter' });
  };
  const swap = () => {
    const visible = slots.filter((s) => s.offsetWidth);
    const waiting = slots.filter((s) => !s.offsetWidth);
    const from = visible.filter((s) => !recent.includes(s));
    const a = gsap.utils.random(from);
    const b = waiting.length ? waiting[next++ % waiting.length] : gsap.utils.random(from.filter((s) => s !== a));
    const logoA = a.firstElementChild as HTMLElement;
    const logoB = b.firstElementChild as HTMLElement;
    bring(a, logoB, 0);
    bring(b, logoA, waiting.length ? 0 : 0.2);
    recent = waiting.length ? [...recent, a].slice(-3) : [a, b];
  };
  const timer = gsap.delayedCall(SWAP_EVERY, function tick() {
    if (seen && !held && !document.hidden) swap();
    timer.restart(true);
  });
  return () => timer.kill();
}

export function initProjects() {
  initFilters();
  return initLogoWall();
}
