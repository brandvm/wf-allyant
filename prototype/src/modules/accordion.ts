// [data-accordion]: rows that open one at a time; one always stays open.
// [data-accordion-item] > button[data-accordion-button] + [data-accordion-panel];
// data-accordion-open on the item open at load (else the first).
// [data-accordion-visual] elements in the same [data-accordion-scope] (or in
// the accordion) switch with the rows, by order: the current one carries
// data-accordion-state="active", the others "idle".
// The row's state is data-accordion-state="open" | "closed" on the item.
export function initAccordion() {
  document.querySelectorAll<HTMLElement>('[data-accordion]').forEach((root, n) => {
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-accordion-item]'));
    const visuals = Array.from((root.closest('[data-accordion-scope]') ?? root).querySelectorAll<HTMLElement>('[data-accordion-visual]'));
    if (!items.length) return;
    const part = (item: HTMLElement, name: string) => item.querySelector<HTMLElement>(`[data-accordion-${name}]`);
    const show = (current: number) => {
      items.forEach((item, i) => {
        const open = i === current;
        item.dataset.accordionState = open ? 'open' : 'closed';
        part(item, 'button')?.setAttribute('aria-expanded', String(open));
        part(item, 'panel')?.toggleAttribute('inert', !open);
      });
      visuals.forEach((v, i) => {
        v.dataset.accordionState = i === current ? 'active' : 'idle';
        v.setAttribute('aria-hidden', String(i !== current));
      });
    };
    items.forEach((item, i) => {
      const button = part(item, 'button');
      const panel = part(item, 'panel');
      if (!button || !panel) return;
      panel.id ||= `accordion-${n + 1}-${i + 1}`;
      button.setAttribute('aria-controls', panel.id);
      button.addEventListener('click', () => show(i));
    });
    show(Math.max(0, items.findIndex((i) => i.hasAttribute('data-accordion-open'))));
  });
}
