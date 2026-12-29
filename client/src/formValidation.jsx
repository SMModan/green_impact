import { useEffect } from 'react';
import { message, validateControl, validateForm } from './validate.js';

function fieldWrap(el) {
  return el.closest('.field') || el.closest('label') || el.parentElement;
}

function setFieldError(el, error) {
  const wrap = fieldWrap(el);
  if (!wrap) return;
  wrap.classList.toggle('invalid', Boolean(error));
  el.setAttribute('aria-invalid', error ? 'true' : 'false');
  let node = wrap.querySelector(':scope > .field-error');
  if (!error) {
    node?.remove();
    return;
  }
  if (!node) {
    node = document.createElement('div');
    node.className = 'field-error';
    node.setAttribute('role', 'alert');
    wrap.appendChild(node);
  }
  node.textContent = error;
}

function setFormBanner(form, show) {
  let banner = form.querySelector(':scope > .form-error-banner');
  if (!show) {
    banner?.remove();
    return;
  }
  if (!banner) {
    banner = document.createElement('div');
    banner.className = 'alert form-error-banner';
    banner.setAttribute('role', 'alert');
    form.insertBefore(banner, form.firstChild);
  }
  banner.textContent = message('form');
}

function clearForm(form) {
  form.querySelectorAll('.invalid').forEach((node) => node.classList.remove('invalid'));
  form.querySelectorAll('.field-error').forEach((node) => node.remove());
  form.querySelectorAll('[aria-invalid="true"]').forEach((node) => node.setAttribute('aria-invalid', 'false'));
  setFormBanner(form, false);
}

function applyResults(form, results) {
  clearForm(form);
  results.forEach(({ el, error }) => setFieldError(el, error));
  setFormBanner(form, results.length > 0);
  const first = results[0]?.el;
  if (first) {
    first.focus({ preventScroll: true });
    first.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function shouldSkip(form) {
  if (!(form instanceof HTMLFormElement)) return true;
  if (form.dataset.skipValidation === 'true' || form.getAttribute('novalidate-custom') === 'true') return true;
  if (form.classList.contains('vol-filters') || form.classList.contains('ben-filters') || form.classList.contains('par-filters')) return true;
  return false;
}

export function FormValidationProvider({ children }) {
  useEffect(() => {
    function prepare(form) {
      if (shouldSkip(form)) return;
      form.noValidate = true;
    }

    function prepareAll(root = document) {
      root.querySelectorAll?.('form').forEach(prepare);
      if (root instanceof HTMLFormElement) prepare(root);
    }

    function onSubmit(event) {
      const form = event.target;
      if (shouldSkip(form)) return;
      prepare(form);
      const results = validateForm(form);
      if (!results.length) {
        clearForm(form);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      applyResults(form, results);
    }

    function onInvalid(event) {
      const el = event.target;
      const form = el?.form;
      if (!form || shouldSkip(form)) return;
      event.preventDefault();
      prepare(form);
      applyResults(form, validateForm(form));
    }

    function onFocusIn(event) {
      if (event.target?.form) prepare(event.target.form);
    }

    function onFieldEvent(event) {
      const el = event.target;
      if (!(el instanceof HTMLElement)) return;
      if (!['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) return;
      const form = el.form;
      if (!form || shouldSkip(form)) return;
      prepare(form);
      if (event.type === 'input' && el.getAttribute('aria-invalid') !== 'true') return;
      const error = validateControl(el, form);
      setFieldError(el, error);
      if (!form.querySelector('.invalid')) setFormBanner(form, false);
    }

    prepareAll();
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) prepareAll(node);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('submit', onSubmit, true);
    document.addEventListener('invalid', onInvalid, true);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('blur', onFieldEvent, true);
    document.addEventListener('input', onFieldEvent, true);
    document.addEventListener('change', onFieldEvent, true);
    return () => {
      observer.disconnect();
      document.removeEventListener('submit', onSubmit, true);
      document.removeEventListener('invalid', onInvalid, true);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('blur', onFieldEvent, true);
      document.removeEventListener('input', onFieldEvent, true);
      document.removeEventListener('change', onFieldEvent, true);
    };
  }, []);

  return children;
}
