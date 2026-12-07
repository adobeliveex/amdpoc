const RULES = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  zip: /^\d{5}$/,
  ssn: /^\d{3}-?\d{2}-?\d{4}$/,
};

let counter = 0;

export default function decorate(block) {
  const rows = [...block.children];
  const fieldName = rows[0]?.textContent.trim() || '';
  const rule = (rows[1]?.textContent.trim() || 'email').toLowerCase();
  const regex = RULES[rule] || RULES.email;

  counter += 1;
  const id = `validfield-${counter}`;
  const errorId = `${id}-error`;

  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = fieldName;

  const input = document.createElement('input');
  input.type = rule === 'email' ? 'email' : 'text';
  input.id = id;
  input.name = fieldName;
  input.setAttribute('aria-describedby', errorId);

  const error = document.createElement('p');
  error.id = errorId;
  error.className = 'validfield-error';
  error.setAttribute('aria-live', 'polite');
  error.hidden = true;
  error.textContent = 'Validation failed';

  const validate = () => {
    const value = input.value.trim();
    const valid = value === '' || regex.test(value);
    error.hidden = valid;
    input.setAttribute('aria-invalid', String(!valid));
  };
  input.addEventListener('blur', validate);
  input.addEventListener('input', () => { if (!error.hidden) validate(); });

  const wrapper = document.createElement('div');
  wrapper.className = 'validfield-field';
  wrapper.append(label, input, error);
  block.replaceChildren(wrapper);
}
