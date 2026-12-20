// Insights: category filter, "View more" and card entrances on the list
// page; "On this page", and share links on the article.
// The filter stands in for Finsweet Attributes List v2 (fs-list-* in the
// markup): on the site that script does it and initInsightsFilter goes.
import { gsap, ScrollTrigger, reducedMotion } from './gsap';
import { lenis } from './smooth-scroll';

const all = <T extends HTMLElement>(root: ParentNode, selector: string) => Array.from(root.querySelectorAll<T>(selector));

/** Cards rise while their parts fade: the glass chip fades on itself,
 *  because opacity on a parent switches its backdrop blur off. */
function showCards(cards: HTMLElement[], stagger = 0.08) {
  cards.forEach((card, i) => {
    const parts = all(card, '[data-ins-fade]');
    gsap.fromTo(card, { y: 32 }, { y: 0, duration: 0.9, delay: i * stagger, ease: 'power3.out', overwrite: true, clearProps: 'transform' });
    gsap.fromTo(parts, { opacity: 0 }, { opacity: 1, duration: 0.7, delay: i * stagger, ease: 'power2.out', overwrite: true, clearProps: 'opacity' });
  });
}

function initCardEntrances() {
  if (reducedMotion()) return;
  const cards = all(document, '[data-ins-item]').filter((el) => !el.hidden && el.getBoundingClientRect().top > innerHeight * 0.9);
  if (!cards.length) return;
  gsap.set(cards.flatMap((card) => all(card, '[data-ins-fade]')), { opacity: 0 });
  ScrollTrigger.batch(cards, { start: 'top 90%', once: true, onEnter: (batch) => showCards((batch as HTMLElement[]).filter((c) => !c.hidden)) });
}

function initInsightsFilter() {
  const root = document.querySelector<HTMLElement>('[data-insights]');
  const form = root?.querySelector<HTMLFormElement>('[data-ins-filters]');
  const list = root?.querySelector<HTMLElement>('[data-ins-list]');
  if (!root || !form || !list) return;
  const items = all(list, '[data-ins-item]');
  const pills = all(form, '[data-ins-filter]');
  const count = root.querySelector<HTMLElement>('[data-ins-count]');
  const more = root.querySelector<HTMLElement>('[data-ins-more]');
  const empty = root.querySelector<HTMLElement>('[data-ins-empty]');
  const step = parseInt(list.dataset.insLimit ?? '', 10) || 9;
  let limit = step;

  function render() {
    const radio = form!.querySelector<HTMLInputElement>('input:checked');
    const value = radio?.value ?? '';
    const matches = items.filter((item) => !value || item.dataset.insCategory === value);
    const shown = matches.slice(0, limit);
    items.forEach((item) => (item.hidden = !shown.includes(item)));
    pills.forEach((pill) => pill.classList.toggle('is-active', pill.contains(radio)));
    if (count) {
      const text = `${shown.length} ${shown.length === 1 ? 'Insight' : 'Insights'}`;
      if (count.textContent !== text) count.textContent = text;
    }
    if (more) more.hidden = matches.length <= limit;
    empty?.toggleAttribute('data-ins-shown', !matches.length);
    return shown;
  }
  function settle(fresh: HTMLElement[]) {
    ScrollTrigger.refresh();
    if (!reducedMotion()) showCards(fresh, 0.05);
  }

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('change', () => {
    limit = step;
    settle(render());
  });
  root.querySelector('[data-ins-more-button]')?.addEventListener('click', () => {
    const before = items.filter((item) => !item.hidden);
    limit = Infinity;
    const fresh = render().filter((item) => !before.includes(item));
    settle(fresh);
    fresh[0]?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  });
  root.querySelector('[data-ins-clear]')?.addEventListener('click', () => {
    const first = form.querySelector<HTMLInputElement>('input[type="radio"]');
    if (!first) return;
    first.checked = true;
    limit = step;
    settle(render());
    first.focus({ preventScroll: true });
  });
  render();
}

function initOnThisPage() {
  const body = document.querySelector<HTMLElement>('[data-article-body]');
  const toc = document.querySelector<HTMLElement>('[data-toc]');
  const template = toc?.querySelector<HTMLElement>('[data-toc-item]');
  if (!body || !toc || !template) return;
  const headings = all(body, 'h2').filter((h) => h.textContent?.trim());
  if (!headings.length) {
    toc.hidden = true;
    return;
  }

  const links = headings.map((heading, i) => {
    const title = heading.textContent!.trim();
    const base = title.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `section-${i + 1}`;
    let id = heading.id || base;
    for (let n = 2; document.getElementById(id) && document.getElementById(id) !== heading; n++) id = `${base}-${n}`;
    heading.id = id;
    heading.tabIndex = -1;
    const item = template.cloneNode(true) as HTMLElement;
    const link = item.querySelector<HTMLAnchorElement>('[data-toc-link]')!;
    link.href = `#${id}`;
    item.querySelector('[data-toc-num]')!.textContent = String(i + 1).padStart(2, '0');
    item.querySelector('[data-toc-text]')!.textContent = title;
    template.before(item);
    return link;
  });
  template.remove();

  let current = -1;
  const mark = (index: number) => {
    if (index === current) return;
    current = index;
    links.forEach((link, i) => {
      link.classList.toggle('is-active', i === index);
      if (i === index) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  // The last heading above 40 % of the screen; the first before any is.
  const update = () => mark(Math.max(0, headings.filter((h) => h.getBoundingClientRect().top <= innerHeight * 0.4).length - 1));
  update();
  ScrollTrigger.create({ trigger: body, start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: update });

  const go = (heading: HTMLElement) => {
    const land = () => heading.focus({ preventScroll: true });
    // A number, measured now: Lenis' own position can lag a native scroll.
    const top = heading.getBoundingClientRect().top + scrollY - 7 * parseFloat(getComputedStyle(document.body).fontSize);
    if (lenis) lenis.scrollTo(top, { onComplete: land });
    else {
      heading.scrollIntoView();
      land();
    }
  };
  links.forEach((link, i) =>
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(history.state, '', link.hash);
      go(headings[i]);
    }),
  );
  // Opened with a section's #hash: the ids exist only now.
  const start = headings.find((h) => `#${h.id}` === location.hash);
  if (start) requestAnimationFrame(() => go(start));
}

function initShare() {
  const share = document.querySelector<HTMLElement>('[data-share]');
  if (!share) return;
  const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href || location.origin + location.pathname;
  const title = document.querySelector('h1')?.textContent?.trim() ?? document.title;
  const linkedin = share.querySelector<HTMLAnchorElement>('[data-share-linkedin]');
  const email = share.querySelector<HTMLAnchorElement>('[data-share-email]');
  if (linkedin) linkedin.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  if (email) email.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`;

  const copy = share.querySelector<HTMLButtonElement>('[data-share-copy]');
  const icon = copy?.querySelector('i');
  const status = share.querySelector<HTMLElement>('[data-share-status]');
  let timer = 0;
  copy?.addEventListener('click', async () => {
    let done = true;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      done = false;
    }
    if (status) status.textContent = done ? 'Link copied' : 'Copy failed';
    icon?.classList.toggle('ph-check', done);
    icon?.classList.toggle('ph-link', !done);
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (status) status.textContent = '';
      icon?.classList.replace('ph-check', 'ph-link');
    }, 2400);
  });
  return () => clearTimeout(timer);
}

export function initInsights() {
  initInsightsFilter();
  initCardEntrances();
  initOnThisPage();
  return initShare();
}
