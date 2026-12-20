// A styled list over every [data-select] that holds a real <select>.
// Keyboard and roles follow the ARIA "select-only combobox" pattern; focus
// stays on the field and aria-activedescendant names the current option.
// The real select stays in the form: it keeps the value, `required` and the
// field's name, and fires `input` and `change` as if used directly.

const controls = new WeakMap<HTMLSelectElement, HTMLButtonElement>();

/** What the visitor sees and focuses for a field: the styled button of an
 *  enhanced select, or the field itself. */
export const visibleControl = (field: HTMLElement): HTMLElement =>
  (field instanceof HTMLSelectElement && controls.get(field)) || field;

const el = (tag: string, className: string) => {
  const node = document.createElement(tag);
  node.className = className;
  return node;
};

export function initCustomSelects(root: ParentNode = document) {
  const closers: (() => void)[] = [];
  root.querySelectorAll<HTMLElement>('[data-select]').forEach((wrap) => {
    const select = wrap.querySelector('select');
    if (select && !controls.has(select)) closers.push(enhance(wrap, select));
  });
  if (closers.length) window.addEventListener('resize', () => closers.forEach((close) => close()));
}

function enhance(wrap: HTMLElement, select: HTMLSelectElement) {
  const placeholder = select.options[0]?.value === '' ? select.options[0].text : '';
  const choices = Array.from(select.options).filter((o) => o.value !== '');
  const label = document.querySelector<HTMLLabelElement>(`label[for="${select.id}"]`);

  const button = el('button', 'form-input is-select') as HTMLButtonElement;
  button.type = 'button';
  button.id = `${select.id}-control`;
  const value = el('div', 'select-value');
  const chevron = el('div', 'select-chevron');
  chevron.innerHTML = '<div class="icon"><i class="icon-glyph ph ph-caret-down" aria-hidden="true">&nbsp;</i></div>';
  button.append(value, chevron);

  const menu = el('div', 'select-menu');
  menu.id = `${select.id}-list`;
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('data-lenis-prevent', '');
  menu.tabIndex = -1;
  const items = choices.map((choice, i) => {
    const item = el('div', 'select-option');
    item.id = `${select.id}-option-${i}`;
    item.setAttribute('role', 'option');
    item.textContent = choice.text;
    menu.append(item);
    return item;
  });

  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', menu.id);
  if (select.required) button.setAttribute('aria-required', 'true');
  if (label) {
    label.id ||= `${select.id}-label`;
    label.htmlFor = button.id;
    button.setAttribute('aria-labelledby', label.id);
    menu.setAttribute('aria-labelledby', label.id);
  }
  select.setAttribute('data-select-native', '');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  wrap.append(button, menu);
  controls.set(select, button);

  let open = false;
  let active = -1;
  let typed = '';
  let typedAt = 0;

  const chosen = () => choices.findIndex((c) => c.selected);

  const draw = () => {
    const i = chosen();
    value.textContent = i < 0 ? placeholder : choices[i].text;
    button.classList.toggle('is-placeholder', i < 0);
    items.forEach((item, n) => {
      item.classList.toggle('is-selected', n === i);
      item.setAttribute('aria-selected', String(n === i));
    });
  };

  const setActive = (i: number) => {
    active = Math.max(0, Math.min(items.length - 1, i));
    items.forEach((item, n) => item.classList.toggle('is-active', n === active));
    button.setAttribute('aria-activedescendant', items[active].id);
    // Scroll the list only, never the page.
    const item = items[active];
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
    const end = item.offsetTop + item.offsetHeight - menu.clientHeight;
    if (end > menu.scrollTop) menu.scrollTop = end;
  };

  const toggle = (show: boolean) => {
    if (show === open) return;
    open = show;
    typed = '';
    if (show) {
      const box = button.getBoundingClientRect();
      const below = innerHeight - box.bottom;
      menu.toggleAttribute('data-select-up', below < menu.offsetHeight + 12 && box.top > below);
      setActive(Math.max(0, chosen()));
    } else {
      button.removeAttribute('aria-activedescendant');
    }
    button.setAttribute('aria-expanded', String(show));
    [button, chevron, menu].forEach((node) => node.classList.toggle('is-open', show));
  };

  const choose = (i: number) => {
    if (i < 0 || choices[i].selected) return;
    select.value = choices[i].value;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };

  // Letters jump to the next option that starts with them; the same letter
  // again moves through the options that share it.
  const typeAhead = (key: string, first = active + 1) => {
    const now = performance.now();
    typed = now - typedAt > 600 ? key : typed + key;
    typedAt = now;
    const same = [...typed].every((c) => c === typed[0]);
    const find = (same ? typed[0] : typed).toLowerCase();
    const from = typed.length === 1 || same ? first : active;
    for (let n = 0; n < items.length; n++) {
      const i = (from + n) % items.length;
      if (choices[i].text.toLowerCase().startsWith(find)) return setActive(i);
    }
  };

  button.addEventListener('click', () => toggle(!open));
  button.addEventListener('blur', () => toggle(false));
  button.addEventListener('keydown', (e) => {
    const { key } = e;
    const letter = key.length === 1 && key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
    const typing = key === ' ' && typed !== '' && performance.now() - typedAt < 600;
    if (!open) {
      if (letter) {
        const first = chosen() + 1;
        toggle(true);
        typeAhead(key, first);
      } else if (['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End'].includes(key)) {
        toggle(true);
        if (key === 'Home') setActive(0);
        if (key === 'End') setActive(items.length - 1);
      } else return;
      e.preventDefault();
      return;
    }
    if (key === 'Tab') {
      choose(active);
      toggle(false);
      return; // focus moves on
    }
    if (letter || typing) typeAhead(key);
    else if (key === 'Enter' || key === ' ' || (key === 'ArrowUp' && e.altKey)) {
      choose(active);
      toggle(false);
    } else if (key === 'Escape') toggle(false);
    else if (key === 'ArrowDown') setActive(active + 1);
    else if (key === 'ArrowUp') setActive(active - 1);
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(items.length - 1);
    else if (key === 'PageDown') setActive(active + 10);
    else if (key === 'PageUp') setActive(active - 10);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  // Pressing in the list must not take focus from the field (blur closes it).
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  items.forEach((item, i) => {
    item.addEventListener('mousemove', () => i !== active && setActive(i));
    item.addEventListener('click', () => {
      choose(i);
      toggle(false);
    });
  });
  select.addEventListener('change', draw);
  select.form?.addEventListener('reset', () => setTimeout(draw));

  draw();
  return () => toggle(false);
}
