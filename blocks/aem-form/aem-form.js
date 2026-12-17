import createField from '../form/form-fields.js';

let captchaPromise;
let captchaSiteKey;

const actionTypes = ['send-email', 'database-store', 'registration', 'account-management'];

export function sameOriginUrl(value, suffix) {
  const url = new URL(value, window.location.href);
  if (url.origin !== window.location.origin || !url.pathname.endsWith(suffix)
      || url.username || url.password || url.search || url.hash) {
    throw new Error('Invalid form URL');
  }
  return url.href;
}

function loadCaptcha(siteKey) {
  if (captchaPromise && captchaSiteKey !== siteKey) {
    return Promise.reject(new Error('Multiple reCAPTCHA site keys are not supported'));
  }
  if (!captchaPromise) {
    captchaSiteKey = siteKey;
    captchaPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('reCAPTCHA timed out')), 15000);
      const script = document.createElement('script');
      script.src = `https://www.recaptcha.net/recaptcha/enterprise.js?render=${encodeURIComponent(siteKey)}`;
      script.onload = () => {
        const api = window.grecaptcha?.enterprise;
        if (!api?.ready || !api?.execute) {
          clearTimeout(timeout);
          reject(new Error('reCAPTCHA is unavailable'));
          return;
        }
        api.ready(() => {
          clearTimeout(timeout);
          resolve(api);
        });
      };
      script.onerror = () => {
        clearTimeout(timeout);
        reject(new Error('reCAPTCHA failed to load'));
      };
      document.head.append(script);
    }).catch((error) => {
      captchaPromise = undefined;
      throw error;
    });
  }
  return captchaPromise;
}

export function validateDefinition(data) {
  if (!Array.isArray(data)) throw new Error('Invalid form definition');
  const names = new Set();
  let submitCount = 0;
  let captchaCount = 0;
  let actionCount = 0;
  data.forEach((field) => {
    if (field.kind === 'submit') {
      submitCount += 1;
      if (!field.label) throw new Error('Missing submit label');
    } else if (field.kind === 'recaptcha') {
      captchaCount += 1;
      if (!/^[A-Za-z0-9_-]+$/.test(field.siteKey) || !/^[A-Za-z0-9/_]+$/.test(field.captchaAction)) {
        throw new Error('Invalid reCAPTCHA configuration');
      }
    } else if (field.kind === 'action') {
      actionCount += 1;
      if (!actionTypes.includes(field.actionType)) {
        throw new Error('Invalid form action');
      }
    } else if (field.kind === 'field') {
      if (!['text', 'email', 'text-area'].includes(field.inputKind)
          || !['none', 'validateEmail', 'validateAlphaNumeric'].includes(field.validationRule)
          || (field.inputKind === 'email' && field.validationRule !== 'validateEmail')
          || !['true', 'false'].includes(field.required)
          || !field.label || typeof field.fieldName !== 'string'
          || !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(field.fieldName)
          || field.fieldName === 'g-recaptcha-response' || names.has(field.fieldName)) {
        throw new Error('Invalid field name');
      }
      names.add(field.fieldName);
    } else {
      throw new Error('Unsupported field type');
    }
  });
  if (!names.size || names.size > 50 || submitCount !== 1
      || captchaCount !== 1 || actionCount > 1) {
    throw new Error('Invalid form definition');
  }
}

export function readRows(rows) {
  return rows.map((row) => {
    const cells = [...row.children].map((cell) => cell.textContent.trim());
    if (cells[0] === 'field' && cells.length === 6) {
      const [kind, inputKind, fieldName, label, required, validationRule] = cells;
      return {
        kind, inputKind, fieldName, label, required, validationRule, row,
      };
    }
    if (cells[0] === 'recaptcha' && cells.length === 3) {
      const [kind, siteKey, captchaAction] = cells;
      return {
        kind, siteKey, captchaAction, row,
      };
    }
    if (cells[0] === 'action' && cells.length >= 2 && cells.length <= 6) {
      return { kind: 'action', actionType: cells[1], row };
    }
    if (cells[0] === 'submit' && cells.length === 2) {
      const [kind, label] = cells;
      return { kind, label, row };
    }
    throw new Error('Invalid form component');
  });
}

export function readConfiguration(rows) {
  if (!rows.length || rows[0].children.length !== 1) throw new Error('Invalid form configuration');
  let end = 1;
  while (end < rows.length && rows[end].children.length === 1) end += 1;
  if (end > 7) throw new Error('Invalid form configuration');
  const second = end > 1 ? rows[1].textContent.trim() : '';
  return {
    endpoint: sameOriginUrl(rows[0].querySelector('a')?.href || rows[0].textContent.trim(), '.submit.json'),
    formPath: actionTypes.includes(second) ? '' : second,
    definitionRows: rows.slice(end),
  };
}

function showErrors(form, status, errors) {
  let first;
  Object.entries(errors).forEach(([name, message]) => {
    const field = [...form.querySelectorAll('input, textarea')].find((item) => item.name === name);
    if (!field || typeof message !== 'string') return;
    const error = document.createElement('span');
    error.className = 'aem-form-field-error';
    error.id = `${field.id}-server-error`;
    error.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
    field.parentElement.append(error);
    if (!first) first = field;
  });
  status.textContent = first ? 'Please correct the highlighted fields.' : 'Unable to submit the form. Please try again.';
  if (first) first.focus();
}

function clearErrors(form) {
  form.querySelectorAll('.aem-form-field-error').forEach((error) => {
    const field = error.parentElement.querySelector('[aria-invalid="true"]');
    if (field) {
      const ids = (field.getAttribute('aria-describedby') || '').split(' ').filter((id) => id !== error.id);
      if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
      else field.removeAttribute('aria-describedby');
      field.removeAttribute('aria-invalid');
    }
    error.remove();
  });
}

export async function submit(form, status, endpoint, siteKey, action, formPath) {
  if (form.dataset.submitting === 'true') return;
  form.dataset.submitting = 'true';
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  clearErrors(form);
  status.textContent = '';
  try {
    const api = await loadCaptcha(siteKey);
    const token = await api.execute(siteKey, { action });
    if (!token) throw new Error('reCAPTCHA did not return a token');
    const data = Object.fromEntries(new FormData(form).entries());
    data['g-recaptcha-response'] = token;
    const payload = { data };
    if (formPath) payload.formPath = formPath;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (response.ok && result.success === true) {
      status.textContent = 'Your form was submitted.';
      form.reset();
    } else if (result.errors && typeof result.errors === 'object') {
      showErrors(form, status, result.errors);
    } else {
      status.textContent = result.message || 'Unable to submit the form. Please try again.';
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('AEM form submission failed', error);
    status.textContent = 'Unable to submit the form. Please try again.';
  } finally {
    button.disabled = false;
    form.dataset.submitting = 'false';
  }
}

function decorateEditor(block) {
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const values = cells.map((cell) => cell.textContent.trim());
    const kind = values[0];
    if (!['field', 'submit', 'recaptcha', 'action'].includes(kind)) return;

    const preview = document.createElement('div');
    if (kind === 'field') {
      const inputKind = ['text', 'email', 'text-area'].includes(values[1]) ? values[1] : 'text';
      const label = document.createElement('label');
      label.textContent = values[3] || ({ text: 'Text Field', email: 'Email Field', 'text-area': 'Text Area' })[inputKind];
      const input = document.createElement(inputKind === 'text-area' ? 'textarea' : 'input');
      if (inputKind !== 'text-area') input.type = inputKind;
      input.readOnly = true;
      input.tabIndex = -1;
      label.append(input);
      preview.className = 'field-wrapper';
      preview.append(label);
    } else if (kind === 'submit') {
      const button = document.createElement('button');
      button.type = 'button';
      button.tabIndex = -1;
      button.textContent = values[1] || 'Submit';
      preview.append(button);
    } else {
      preview.textContent = kind === 'recaptcha' ? 'Form reCAPTCHA' : 'Form Action (Legacy)';
    }

    cells.forEach((cell) => { cell.hidden = true; });
    row.append(preview);
  });
}

export default async function decorate(block) {
  if (block.hasAttribute('data-aue-resource')) {
    decorateEditor(block);
    return;
  }

  try {
    const { endpoint, formPath, definitionRows } = readConfiguration([...block.children]);
    const definition = readRows(definitionRows);
    validateDefinition(definition);
    const captcha = definition.find((field) => field.kind === 'recaptcha');
    const form = document.createElement('form');
    const fields = await Promise.all(definition.map(async (field) => {
      if (field.kind === 'recaptcha' || field.kind === 'action') {
        field.row.hidden = true;
        return field.row;
      }
      const rendered = await createField({
        Type: field.kind === 'submit' ? 'submit' : field.inputKind,
        Name: field.fieldName || '',
        Label: field.label,
        Mandatory: field.required || '',
        Placeholder: '',
        Value: '',
      }, form);
      field.row.replaceChildren(rendered);
      return field.row;
    }));
    form.append(...fields);
    const status = document.createElement('p');
    status.className = 'aem-form-status';
    status.setAttribute('role', 'status');
    form.append(status);
    block.replaceChildren(form);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (form.reportValidity()) {
        submit(form, status, endpoint, captcha.siteKey, captcha.captchaAction, formPath);
      }
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('AEM form could not be initialized', error);
    block.textContent = 'This form is currently unavailable.';
  }
}
