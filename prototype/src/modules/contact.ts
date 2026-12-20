// Contact form: the fields each enquiry type needs, custom selects, the file
// field's text and errors by field. Sending is webflow.js's job on the site
// (webflow-forms.ts stands in for it here).
//
// [data-form-enquiry]      the enquiry select; its options count from 1
// [data-form-show-for]     the enquiries a row shows for ("none 1 2");
//                          "none" = before one is chosen
// [data-form-details]      from enquiry 3 on it becomes a message, with its
//                          data-message-label and data-message-placeholder
// [data-form-error]        a field's error text, inside [data-form-field]
import { initCustomSelects, visibleControl } from './custom-select';
import { ScrollTrigger, reducedMotion } from './gsap';
import { lenis } from './smooth-scroll';
import { initWebflowForms } from './webflow-forms';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const FIELDS = 'input, select, textarea';

export function initContact() {
  const form = document.querySelector<HTMLFormElement>('[data-form-element]');
  if (!form) return;
  initCustomSelects(form);
  initEnquiry(form);
  initFileField(form);
  initValidation(form);
  return initWebflowForms(showResult);
}

function initEnquiry(form: HTMLFormElement) {
  const enquiry = form.querySelector<HTMLSelectElement>('[data-form-enquiry]');
  if (!enquiry) return;
  const rows = form.querySelectorAll<HTMLElement>('[data-form-show-for]');
  const details = form.querySelector<HTMLTextAreaElement>('[data-form-details]');
  const label = form.querySelector<HTMLElement>('[data-form-label]');
  const project = { label: label?.textContent ?? '', placeholder: details?.placeholder ?? '' };

  const update = () => {
    const number = enquiry.selectedIndex;
    rows.forEach((row) => {
      const on = (row.dataset.formShowFor ?? '').split(' ').includes(number > 0 ? String(number) : 'none');
      row.toggleAttribute('data-form-off', !on);
      // A disabled field is not sent; what was filled in stays for a change back.
      row.querySelectorAll<Field>(FIELDS).forEach((field) => (field.disabled = !on));
    });
    const message = number > 2;
    if (label) label.textContent = message ? (details?.dataset.messageLabel ?? project.label) : project.label;
    if (details) details.placeholder = message ? (details.dataset.messagePlaceholder ?? '') : project.placeholder;
    ScrollTrigger.refresh();
  };
  enquiry.addEventListener('change', update);
  update();
}

function initFileField(form: HTMLFormElement) {
  form.querySelectorAll<HTMLInputElement>('[data-file]').forEach((input) => {
    const box = input.parentElement?.querySelector<HTMLElement>('[data-file-box]');
    const text = box?.querySelector<HTMLElement>('[data-file-text]');
    if (!box || !text) return;
    const empty = text.textContent;
    input.addEventListener('change', () => {
      const names = Array.from(input.files ?? [], (f) => f.name);
      text.textContent = names.length > 1 ? `${names.length} files: ${names.join(', ')}` : (names[0] ?? empty);
      box.classList.toggle('is-placeholder', !names.length);
    });
  });
}

const isValid = (field: Field) => {
  const value = field.value.trim();
  if (!value) return !field.required;
  if (field.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  if (field.type === 'tel') return /^[+\d\s().\-x]+$/i.test(value) && value.replace(/\D/g, '').length >= 10;
  return true;
};

function initValidation(form: HTMLFormElement) {
  form.noValidate = true; // our messages instead of the browser's bubbles

  const mark = (field: Field, ok: boolean) => {
    const box = field.closest<HTMLElement>('[data-form-field]');
    const error = box?.querySelector<HTMLElement>('[data-form-error]');
    if (!box || !error) return;
    const control = visibleControl(field);
    error.id ||= `${field.id}-error`;
    box.toggleAttribute('data-form-invalid', !ok);
    control.classList.toggle('is-error', !ok);
    if (ok) {
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    } else {
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', error.id);
    }
  };
  const checked = () => Array.from(form.querySelectorAll<Field>(FIELDS)).filter((f) => !f.disabled && f.closest('[data-form-field]')?.querySelector('[data-form-error]'));

  const clear = (e: Event) => {
    const field = e.target as Field;
    if (field.matches(FIELDS) && field.closest('[data-form-invalid]')) mark(field, true);
  };
  form.addEventListener('input', clear);
  form.addEventListener('change', clear);

  form.addEventListener('submit', (e) => {
    const wrong = checked().filter((field) => {
      const ok = isValid(field);
      mark(field, ok);
      return !ok;
    });
    if (!wrong.length) return;
    e.preventDefault();
    e.stopPropagation(); // webflow.js listens on the document
    const first = visibleControl(wrong[0]);
    first.focus({ preventScroll: true });
    reveal(wrong[0].closest<HTMLElement>('[data-form-field]') ?? first);
  });
}

/** Brings an element into view, clear of the nav, only when it isn't. */
function reveal(target: HTMLElement) {
  const box = target.getBoundingClientRect();
  if (box.top >= 110 && box.bottom <= innerHeight - 24) return;
  const top = box.top + scrollY - 140;
  if (lenis) lenis.scrollTo(top);
  else window.scrollTo({ top, behavior: reducedMotion() ? 'instant' : 'smooth' });
}

function showResult(shown: HTMLElement | null) {
  ScrollTrigger.refresh();
  if (!shown) return;
  shown.focus({ preventScroll: true });
  reveal(shown.closest<HTMLElement>('[data-form]')?.querySelector<HTMLElement>('[data-form-element]')?.style.display === 'none'
    ? shown.closest<HTMLElement>('[data-form]')!
    : shown);
}
