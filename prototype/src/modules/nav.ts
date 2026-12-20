// Nav: links pill moves to the centre and the button appears after 40 px;
// hides on the way down, returns on the way up; dark glass over areas
// marked data-nav-theme="dark"; full-screen menu on tablet and phone.
import { lenis } from './smooth-scroll';

/** Set by initNav; for the page transition (transition.ts). */
export let closeNavMenu = () => {};
export let refreshNav = () => {};

export function initNav() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  if (!nav) return;
  const scrolled = nav.querySelectorAll<HTMLElement>('[data-nav-scroll]');
  const themed = nav.querySelectorAll<HTMLElement>('[data-nav-theme-target]');
  const toggle = nav.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const menu = nav.querySelector<HTMLElement>('[data-nav-menu]');
  const label = nav.querySelector<HTMLElement>('[data-nav-toggle-label]');
  const icon = nav.querySelector<HTMLElement>('[data-nav-toggle-icon]');
  let last = scrollY;
  let open = false;

  // Stands in for Webflow's Current state, on the first load.
  const path = location.pathname.replace(/\/$/, '') || '/';
  nav.querySelectorAll<HTMLAnchorElement>('[data-nav-menu] a').forEach((a) => {
    if (a.pathname !== path) return;
    a.setAttribute('aria-current', 'page');
    a.classList.add('w--current');
  });

  const update = () => {
    const y = Math.max(0, scrollY);
    scrolled.forEach((el) => el.classList.toggle('is-scrolled', y > 40));
    if (Math.abs(y - last) > 4) {
      nav.toggleAttribute('data-nav-hidden', !open && y > last && y > 200 && !nav.contains(document.activeElement?.matches(':focus-visible') ? document.activeElement : null));
      last = y;
    }
    const mid = nav.offsetHeight / 2 + 10;
    const dark = !open && Array.from(document.querySelectorAll('[data-nav-theme="dark"]')).some((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    });
    themed.forEach((el) => el.classList.toggle('is-on-dark', dark));
  };

  const setOpen = (next: boolean) => {
    if (!toggle || !menu || open === next) return;
    open = next;
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Close' : 'Menu';
    icon?.classList.toggle('ph-list', !open);
    icon?.classList.toggle('ph-x', open);
    document.documentElement.classList.toggle('is-menu-open', open);
    document.querySelector('.g-main-w')?.toggleAttribute('inert', open);
    nav.removeAttribute('data-nav-hidden');
    if (open) lenis?.stop();
    else lenis?.start();
    update();
  };

  toggle?.addEventListener('click', () => setOpen(!open));
  menu?.addEventListener('click', (e) => (e.target as Element).closest('a') && setOpen(false));
  nav.addEventListener('focusin', () => nav.removeAttribute('data-nav-hidden'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      setOpen(false);
      toggle?.focus();
    }
  });
  matchMedia('(min-width: 992px)').addEventListener('change', () => setOpen(false));
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
  closeNavMenu = () => setOpen(false);
  refreshNav = () => {
    last = scrollY;
    nav.removeAttribute('data-nav-hidden');
    update();
  };
}
