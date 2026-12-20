// Service template. The covers strip itself is sliders.ts (data-services).
export function initService() {
  initCoverSteps();
  initDeliverables();
}

/** [data-svc-steps]: the three-part progress under the covers. The parts fill
 *  one after another with the strip and jump to its start, middle and end. */
function initCoverSteps() {
  document.querySelectorAll<HTMLElement>('[data-svc-steps]').forEach((steps) => {
    const strip = steps.closest('[data-services]')?.querySelector<HTMLElement>('[data-services-strip]');
    const parts = Array.from(steps.querySelectorAll<HTMLElement>('[data-svc-step]'));
    if (!strip || parts.length < 2) return;
    const fills = parts.map((part) => part.querySelector<HTMLElement>('[data-svc-step-fill]'));
    const room = () => Math.max(0, strip.scrollWidth - strip.clientWidth);
    const last = parts.length - 1;
    const update = () => {
      const p = room() ? strip.scrollLeft / room() : 0;
      fills.forEach((fill, i) => {
        if (fill) fill.style.transform = `scaleX(${Math.min(1, Math.max(0, 1 + p * last - i))})`;
        parts[i].toggleAttribute('aria-current', i === Math.round(p * last));
        if (parts[i].hasAttribute('aria-current')) parts[i].setAttribute('aria-current', 'true');
      });
    };
    parts.forEach((part, i) => {
      part.addEventListener('click', () => {
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        strip.scrollTo({ left: (room() * i) / last, behavior: still ? 'auto' : 'smooth' });
      });
    });
    strip.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  });
}

/** [data-svc-deliverables]: the card under the pointer or with focus is the
 *  wide one and shows its text; the last one stays open. */
function initDeliverables() {
  document.querySelectorAll<HTMLElement>('[data-svc-deliverables]').forEach((row) => {
    const cards = Array.from(row.querySelectorAll<HTMLElement>('[data-svc-deliverable]'));
    const open = (card: HTMLElement) => cards.forEach((c) => (c.dataset.svcDeliverable = c === card ? 'active' : 'idle'));
    cards.forEach((card) => {
      card.addEventListener('pointerenter', () => open(card));
      card.addEventListener('focus', () => open(card));
      card.addEventListener('click', () => open(card));
    });
  });
}
