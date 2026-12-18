import { getMetadata } from '../../scripts/aem.js';

const DEFAULT_GATEWAY = '/bin/public/amd/eds/forms';
const FAILURE_MESSAGE = 'Unable to submit the form. Please try again.';
const SUCCESS_MESSAGE = 'Thank you. Your form was submitted.';
const NAME = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

const CONFIG = ['formId', 'action', 'successMessage'];
const COMMON = ['fieldName', 'label', 'required'];
const TEXT = [...COMMON, 'constraint', 'maxLength', 'placeholder', 'help', 'requiredMessage', 'constraintMessage'];

/**
 * The cells that follow the field type in a row, per field type. The order must match the
 * model in _aem-form.json and properties() of the backend validator for the type.
 */
export const FIELD_TYPES = {
  text: TEXT,
  textarea: TEXT,
  options: [...COMMON, 'display', 'options', 'requiredMessage'],
  lookup: [...COMMON, 'source', 'requiredMessage'],
  recaptcha: ['siteKey', 'captchaAction'],
  submit: ['label'],
};

let captchaPromise;
let captchaSiteKey;
let fieldCount = 0;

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

/**
 * The gateway is a site-level setting: the "form-gateway" page metadata, or the same-origin
 * route when it is not set.
 */
export function gatewayUrl(value = getMetadata('form-gateway')) {
  const url = new URL(value || DEFAULT_GATEWAY, window.location.href);
  const trusted = url.protocol === 'https:' || url.origin === window.location.origin
    || url.hostname === 'localhost';
  if (!trusted || url.username || url.password || url.search || url.hash) {
    throw new Error('Invalid form gateway');
  }
  return url.href.replace(/\/$/, '');
}

/**
 * Reads the block rows: one single-cell row per form property, then one row per field with the
 * field type in the first cell. The form properties end with one action fragment picker per
 * action; only the picker of the selected action is shown to the author.
 */
export function readForm(rows) {
  const config = { fragments: [] };
  const fields = [];
  rows.forEach((row) => {
    const cells = [...row.children].map((cell) => cell.textContent.trim());
    if (!fields.length && cells.length === 1) {
      const property = CONFIG[Object.keys(config).length - 1];
      if (property) [config[property]] = cells;
      else if (cells[0]) config.fragments.push(cells[0]);
    } else if (cells.length) {
      const [type, ...values] = cells;
      const field = { type, row };
      (FIELD_TYPES[type] || []).forEach((property, index) => { field[property] = values[index] || ''; });
      fields.push(field);
    }
  });
  return { config, fields };
}

/** Rejects a form the gateway would also refuse, so visitors never fill in a broken form. */
export function validateForm({ config, fields }) {
  if (!NAME.test(config.formId || '')) throw new Error('Missing or invalid form ID');
  if (!config.action) throw new Error('Missing form action');
  // the settings of an action are picked from the folder named after it
  if (!config.fragments.some((path) => path.includes(`/${config.action}/`))) {
    throw new Error('Missing form action settings');
  }
  const names = new Set();
  fields.forEach((field) => {
    if (!FIELD_TYPES[field.type]) throw new Error(`Unsupported field type: ${field.type}`);
    if (!FIELD_TYPES[field.type].includes('fieldName')) return;
    if (!NAME.test(field.fieldName) || names.has(field.fieldName)) {
      throw new Error(`Invalid or duplicate field name: ${field.fieldName}`);
    }
    names.add(field.fieldName);
  });
  const captcha = fields.filter((field) => field.type === 'recaptcha');
  if (!names.size || fields.filter((field) => field.type === 'submit').length !== 1 || captcha.length !== 1
      || !/^[A-Za-z0-9_-]+$/.test(captcha[0].siteKey) || !/^[A-Za-z0-9/_]+$/.test(captcha[0].captchaAction)) {
    throw new Error('A form needs fields, one reCAPTCHA and one submit button');
  }
}

/** Options are authored as a comma-separated list of "value=Label" or plain labels. */
export function readOptions(text) {
  return text.split(',').map((option) => {
    const [value, ...label] = option.split('=');
    return { value: value.trim(), label: (label.join('=') || value).trim() };
  }).filter((option) => option.value);
}

function addOptions(select, options) {
  options.forEach(({ value, label }) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
}

async function loadLookup(select, gateway, source) {
  try {
    const response = await fetch(`${gateway}/lookup?source=${encodeURIComponent(source)}`);
    if (!response.ok) throw new Error(`Lookup ${source} returned ${response.status}`);
    addOptions(select, (await response.json()).options);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('AEM form lookup could not be loaded', error);
  }
}

function createControl(field, gateway) {
  if (field.type === 'textarea') return document.createElement('textarea');
  if (field.type === 'text') {
    const input = document.createElement('input');
    input.type = { email: 'email', phone: 'tel' }[field.constraint] || 'text';
    return input;
  }
  const select = document.createElement('select');
  select.append(document.createElement('option'));
  if (field.type === 'options') addOptions(select, readOptions(field.options));
  else if (gateway) loadLookup(select, gateway, field.source);
  return select;
}

/**
 * Renders a field with an empty message element under the control. The same element shows
 * every message for the field, so server messages always appear under their field.
 */
export function renderField(field, gateway) {
  const wrapper = document.createElement('div');
  wrapper.className = `field-wrapper ${field.type}-wrapper`;
  if (field.type === 'submit') {
    const button = document.createElement('button');
    button.type = 'submit';
    button.className = 'button';
    button.textContent = field.label || 'Submit';
    wrapper.append(button);
    return wrapper;
  }

  fieldCount += 1;
  const id = `aem-form-field-${fieldCount}`;
  const required = field.required === 'true';
  const describedBy = [`${id}-error`];
  wrapper.dataset.field = field.fieldName;

  if (field.type === 'options' && ['radio', 'checkbox'].includes(field.display)) {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = field.label;
    if (required) legend.dataset.required = 'true';
    group.append(legend);
    group.setAttribute('aria-describedby', describedBy[0]);
    readOptions(field.options).forEach(({ value, label }) => {
      const option = document.createElement('label');
      const input = document.createElement('input');
      input.type = field.display;
      input.name = field.fieldName;
      input.value = value;
      option.append(input, ` ${label}`);
      group.append(option);
    });
    wrapper.append(group);
  } else {
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = field.label;
    if (required) label.dataset.required = 'true';
    const control = createControl(field, gateway);
    control.id = id;
    control.name = field.fieldName;
    control.required = required;
    if (field.placeholder) control.placeholder = field.placeholder;
    if (Number(field.maxLength) > 0) control.maxLength = Number(field.maxLength);
    wrapper.append(label, control);
    if (field.help) {
      const help = document.createElement('p');
      help.className = 'aem-form-help';
      help.id = `${id}-help`;
      help.textContent = field.help;
      describedBy.unshift(help.id);
      wrapper.append(help);
    }
    control.setAttribute('aria-describedby', describedBy.join(' '));
  }

  const error = document.createElement('p');
  error.className = 'aem-form-field-error';
  error.id = `${id}-error`;
  error.hidden = true;
  wrapper.append(error);
  return wrapper;
}

function setError(wrapper, message) {
  const error = wrapper.querySelector('.aem-form-field-error');
  error.textContent = message || '';
  error.hidden = !message;
  wrapper.querySelectorAll('input, textarea, select').forEach((control) => {
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  });
}

function findWrapper(form, name) {
  return [...form.querySelectorAll('.field-wrapper')].find((wrapper) => wrapper.dataset.field === name);
}

/**
 * Shows each message under its field and focuses the first invalid field. Errors without a
 * field, such as a failed reCAPTCHA, go to the form status.
 */
export function showErrors(form, status, errors) {
  const general = [];
  let first;
  errors.forEach(({ field, message }) => {
    const wrapper = field && findWrapper(form, field);
    if (!wrapper) {
      general.push(message);
    } else if (wrapper.querySelector('.aem-form-field-error').hidden) {
      setError(wrapper, message);
      first = first || wrapper.querySelector('input, textarea, select');
    }
  });
  status.textContent = general.join(' ');
  if (first) first.focus();
}

/** Checkbox groups submit their selected values comma-separated. */
export function readValues(form) {
  const data = {};
  new FormData(form).forEach((value, name) => {
    data[name] = name in data ? `${data[name]},${value}` : value;
  });
  return data;
}

async function post(gateway, endpoint, payload) {
  const response = await fetch(`${gateway}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });
  return response.json();
}

async function submit(form, status, context) {
  if (form.dataset.submitting === 'true') return;
  form.dataset.submitting = 'true';
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  form.querySelectorAll('.field-wrapper[data-field]').forEach((wrapper) => setError(wrapper, ''));
  status.textContent = '';
  try {
    const { siteKey, captchaAction } = context.captcha;
    const api = await loadCaptcha(siteKey);
    const captchaToken = await api.execute(siteKey, { action: captchaAction });
    const result = await post(context.gateway, 'submit', {
      ...context.envelope, data: readValues(form), captchaToken,
    });
    if (result.status === 'ok') {
      form.replaceChildren(status);
      status.textContent = context.successMessage || SUCCESS_MESSAGE;
    } else if (result.status === 'invalid' && Array.isArray(result.errors)) {
      showErrors(form, status, result.errors);
    } else {
      status.textContent = result.message || FAILURE_MESSAGE;
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('AEM form submission failed', error);
    status.textContent = FAILURE_MESSAGE;
  } finally {
    button.disabled = false;
    form.dataset.submitting = 'false';
  }
}

/** Asks the gateway to check one field as soon as the visitor changes it. */
async function validateInline(form, control, context) {
  const { name } = control;
  const wrapper = name && findWrapper(form, name);
  if (!wrapper || form.dataset.submitting === 'true') return;
  const value = readValues(form)[name] || '';
  // Best effort: the submission is validated again on the server.
  const result = await post(context.gateway, 'validate', {
    ...context.envelope, data: { [name]: value }, fields: [name],
  }).catch(() => null);
  if (!result || form.dataset.submitting === 'true' || (readValues(form)[name] || '') !== value) return;
  const error = result.status === 'invalid' && result.errors.find((item) => item.field === name);
  setError(wrapper, error ? error.message : '');
}

function decorateEditor(block) {
  const { fields } = readForm([...block.children]);
  [...block.children].forEach((row) => {
    const field = fields.find((item) => item.row === row);
    [...row.children].forEach((cell) => { cell.hidden = true; });
    if (!field || !FIELD_TYPES[field.type]) return;
    const preview = field.type === 'recaptcha' ? document.createElement('p') : renderField(field);
    if (field.type === 'recaptcha') preview.textContent = 'Form reCAPTCHA';
    preview.inert = true;
    row.append(preview);
  });
}

export default async function decorate(block) {
  if (block.hasAttribute('data-aue-resource')) {
    decorateEditor(block);
    return;
  }

  try {
    const definition = readForm([...block.children]);
    validateForm(definition);
    const { config, fields } = definition;
    const context = {
      gateway: gatewayUrl(),
      envelope: {
        page: block.closest('[data-fragment-path]')?.dataset.fragmentPath || window.location.pathname,
        formId: config.formId,
        lang: document.documentElement.lang || 'en',
      },
      captcha: fields.find((field) => field.type === 'recaptcha'),
      successMessage: config.successMessage,
    };

    const form = document.createElement('form');
    form.noValidate = true;
    fields.filter((field) => field.type !== 'recaptcha').forEach((field) => {
      field.row.replaceChildren(renderField(field, context.gateway));
      form.append(field.row);
    });
    const status = document.createElement('p');
    status.className = 'aem-form-status';
    status.setAttribute('role', 'status');
    form.append(status);
    block.replaceChildren(form);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submit(form, status, context);
    });
    form.addEventListener('change', (event) => validateInline(form, event.target, context));
    form.addEventListener('input', (event) => {
      const wrapper = event.target.closest('.field-wrapper[data-field]');
      if (wrapper) setError(wrapper, '');
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('AEM form could not be initialized', error);
    block.textContent = 'This form is currently unavailable.';
  }
}
