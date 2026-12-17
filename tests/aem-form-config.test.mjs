import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

globalThis.window = {
  location: new URL('https://example.test/contact'),
  addEventListener() {},
};
globalThis.document = {
  querySelector() { return null; },
  dispatchEvent() {},
};

const { readConfiguration, readRows } = await import('../blocks/aem-form/aem-form.js');

const row = (...cells) => ({
  children: cells.map((textContent) => ({ textContent })),
  textContent: cells.join(''),
  querySelector: () => null,
});

test('form properties expose the action and the matching conditional profile', async () => {
  const definition = JSON.parse(await readFile(new URL('../blocks/aem-form/_aem-form.json', import.meta.url)));
  const model = definition.models.find((item) => item.id === 'aem-form');
  assert.ok(model.fields.some((field) => field.name === 'actionType'));
  const fields = model.fields.filter((field) => field.condition);
  const visible = (type) => fields.filter((field) => {
    const [variable, value] = field.condition['==='];
    return variable.var === 'actionType' && type === value;
  }).map((field) => field.name);
  assert.deepEqual(visible('send-email'), ['emailProfile']);
  assert.deepEqual(visible('database-store'), ['databaseProfile']);
  assert.deepEqual(visible('registration'), ['registrationProfile']);
  assert.deepEqual(visible('account-management'), ['accountProfile']);
});

test('reads parent action metadata without treating it as form fields', () => {
  const result = readConfiguration([
    row('/forms/contact.submit.json'),
    row('/content/test/page/form'),
    row('send-email'),
    row('contact'),
    row(''),
    row(''),
    row(''),
    row('field', 'text', 'name', 'Name', 'true', 'none'),
  ]);
  assert.equal(result.formPath, '/content/test/page/form');
  assert.equal(readRows(result.definitionRows)[0].fieldName, 'name');
});

test('supports existing forms and forms without an authored path', () => {
  const field = row('field', 'text', 'name', 'Name', 'true', 'none');
  assert.equal(readConfiguration([row('/contact.submit.json'), field]).formPath, '');
  assert.equal(readConfiguration([row('/contact.submit.json'), row('/content/test/form'), field]).formPath,
    '/content/test/form');
  const withAction = readConfiguration([row('/contact.submit.json'), row('send-email'), row('contact'), field]);
  assert.equal(withAction.formPath, '');
  assert.equal(readRows(withAction.definitionRows)[0].fieldName, 'name');
});

test('rejects unexpected extra form configuration rows', () => {
  assert.throws(() => readConfiguration(Array.from({ length: 8 }, () => row('value'))));
});
