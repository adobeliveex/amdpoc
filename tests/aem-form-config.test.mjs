import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

globalThis.window = {
  location: new URL('https://www.example.test/en/contact'),
  addEventListener() {},
};
globalThis.document = {
  querySelector() { return null; },
  dispatchEvent() {},
};

const {
  FIELD_TYPES, gatewayUrl, readForm, readOptions, validateForm,
} = await import('../blocks/aem-form/aem-form.js');

const row = (...cells) => ({ children: cells.map((textContent) => ({ textContent })) });

// the block as published for the site root, with the cells of the current models
const published = () => [
  row('contact'),
  row('contact-sales'),
  row(''),
  row('text', 'firstName', 'First name', 'true', 'roman', '40', '', '', 'Enter your first name.', ''),
  row('textarea', 'message', 'Message', 'false', 'none'),
  row('options', 'topic', 'Topic', 'false', 'radio', 'sales=Sales, Other', ''),
  row('lookup', 'country', 'Country', 'true', 'country', ''),
  row('recaptcha', 'site-key', 'contact'),
  row('submit', 'Send'),
];

test('each Universal Editor model renders its cells in the order the block reads them', async () => {
  const { models } = JSON.parse(await readFile(new URL('../blocks/aem-form/_aem-form.json', import.meta.url)));
  const items = models.filter((model) => model.id !== 'aem-form');
  const types = [];
  items.forEach((model) => {
    const [kind, ...fields] = model.fields;
    assert.equal(kind.name, 'kind', model.id);
    kind.options.forEach(({ value }) => {
      types.push(value);
      assert.deepEqual(fields.map((field) => field.name), FIELD_TYPES[value], `${model.id} / ${value}`);
    });
  });
  assert.deepEqual(types.sort(), Object.keys(FIELD_TYPES).sort());
  assert.deepEqual(
    models.find((model) => model.id === 'aem-form').fields.map((field) => field.name),
    ['formId', 'actionProfile', 'successMessage'],
  );
});

test('reads form properties and typed fields from the published rows', () => {
  const form = readForm(published());
  validateForm(form);
  assert.deepEqual(form.config, { formId: 'contact', actionProfile: 'contact-sales', successMessage: '' });
  const [firstName, message] = form.fields;
  assert.equal(firstName.type, 'text');
  assert.equal(firstName.constraint, 'roman');
  assert.equal(firstName.requiredMessage, 'Enter your first name.');
  // a row authored before a property was added has fewer cells
  assert.equal(message.maxLength, '');
  assert.equal(form.fields.at(-1).label, 'Send');
});

test('refuses forms the gateway would refuse', () => {
  const broken = (change) => {
    const rows = published();
    change(rows);
    return () => validateForm(readForm(rows));
  };
  assert.throws(broken((rows) => { rows[0] = row(''); }), /form ID/);
  assert.throws(broken((rows) => { rows[1] = row(''); }), /action profile/);
  assert.throws(broken((rows) => rows.push(row('upload', 'file', 'File'))), /Unsupported field type/);
  assert.throws(broken((rows) => rows.push(row('text', 'firstName', 'Again'))), /duplicate field name/);
  assert.throws(broken((rows) => rows.push(row('text', 'first name', 'Spaces'))), /Invalid/);
  assert.throws(broken((rows) => rows.splice(7, 1)), /reCAPTCHA/);
  assert.throws(broken((rows) => rows.push(row('submit', 'Again'))), /submit/);
});

test('options submit their value and show their label', () => {
  assert.deepEqual(readOptions('sales=Sales team, Other, , a=b=c'), [
    { value: 'sales', label: 'Sales team' },
    { value: 'Other', label: 'Other' },
    { value: 'a', label: 'b=c' },
  ]);
});

test('the gateway defaults to the same-origin route and must be HTTPS elsewhere', () => {
  assert.equal(gatewayUrl(''), 'https://www.example.test/bin/public/amd/eds/forms');
  assert.equal(
    gatewayUrl('https://stage.example.test/bin/public/amd/eds/forms/'),
    'https://stage.example.test/bin/public/amd/eds/forms',
  );
  assert.equal(
    gatewayUrl('http://localhost:4503/bin/public/amd/eds/forms'),
    'http://localhost:4503/bin/public/amd/eds/forms',
  );
  assert.throws(() => gatewayUrl('http://stage.example.test/forms'));
  assert.throws(() => gatewayUrl('https://stage.example.test/forms?x=1'));
});
