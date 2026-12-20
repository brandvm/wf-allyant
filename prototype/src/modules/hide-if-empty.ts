// [data-hide-if-empty]: hides a section whose list has no items, which
// Webflow's conditional visibility can't read. Items are the children of its
// [data-collection] list (Webflow: .w-dyn-item), without data-hide-ignore.
export function initHideIfEmpty() {
  document.querySelectorAll<HTMLElement>('[data-hide-if-empty]').forEach((box) => {
    const list = box.querySelector('[data-collection]');
    const items = list ? Array.from(list.children).filter((el) => !el.hasAttribute('data-hide-ignore')) : [];
    if (!items.length) box.style.display = 'none';
  });
}
