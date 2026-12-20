// [data-team]: pointing at, focusing or pressing a row makes that person
// active and swaps the portrait; the round button opens their biography,
// Escape closes it.
export function initCoTeam() {
  const root = document.querySelector<HTMLElement>('[data-team]');
  const stage = root?.querySelector<HTMLElement>('[data-team-stage]');
  const toggle = root?.querySelector<HTMLButtonElement>('[data-team-toggle]');
  if (!root || !stage || !toggle) return;
  const rows = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-team-row]'));
  const people = Array.from(root.querySelectorAll<HTMLElement>('[data-team-person]'));
  let current = Math.max(0, rows.findIndex((r) => r.classList.contains('is-active')));
  let open = false;

  const label = () => {
    const name = rows[current]?.querySelector('[data-field="Name"]')?.textContent ?? '';
    toggle.setAttribute('aria-label', `${open ? 'Close' : 'Read'} the biography of ${name}`);
  };
  const show = (i: number) => {
    if (i === current) return;
    current = i;
    rows.forEach((r, n) => {
      r.classList.toggle('is-active', n === i);
      r.setAttribute('aria-pressed', String(n === i));
    });
    people.forEach((p, n) => p.classList.toggle('is-active', n === i));
    const bio = people[i]?.querySelector('[data-team-bio]');
    if (bio) bio.scrollTop = 0;
    label();
  };
  const setOpen = (on: boolean) => {
    open = on;
    stage.setAttribute('data-team-open', String(on));
    toggle.setAttribute('aria-expanded', String(on));
    label();
  };

  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show(i));
    row.addEventListener('focus', () => show(i));
    row.addEventListener('click', () => show(i));
  });
  toggle.addEventListener('click', () => setOpen(!open));
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) setOpen(false); });
  label();
}
