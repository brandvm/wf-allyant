// PROTOTYPE-ONLY stand-in for webflow.js's form handling. It NEVER sends
// anything anywhere: it shows the submit button's waiting text, then the
// form's own success message. `?form-error` in the address shows the
// failure message instead. On the site webflow.js does this; not moved to
// the repo.

export function initWebflowForms(onResult: (shown: HTMLElement | null) => void) {
  let timer = 0;
  // Bound to the document like webflow.js, so a module that stops an
  // invalid submit at the form stops it here as well.
  document.addEventListener('submit', (e) => {
    const form = e.target as HTMLFormElement;
    const block = form.closest<HTMLElement>('[data-form]');
    if (!block) return;
    e.preventDefault();
    const done = block.querySelector<HTMLElement>('[data-form-done]');
    const fail = block.querySelector<HTMLElement>('[data-form-fail]');
    const submit = form.querySelector<HTMLButtonElement>('[data-form-submit]');
    const label = submit?.querySelector<HTMLElement>('[data-form-submit-label]');
    const text = label?.textContent ?? '';
    if (fail) fail.style.display = 'none';
    if (submit) submit.disabled = true;
    if (label) label.textContent = submit?.dataset.wait ?? text;
    form.setAttribute('data-form-sending', '');

    timer = window.setTimeout(() => {
      const failed = new URLSearchParams(location.search).has('form-error');
      if (submit) submit.disabled = false;
      if (label) label.textContent = text;
      form.removeAttribute('data-form-sending');
      if (!failed) form.style.display = 'none';
      const shown = failed ? fail : done;
      if (shown) shown.style.display = 'block';
      onResult(shown);
    }, 900);
  });
  return () => clearTimeout(timer);
}
