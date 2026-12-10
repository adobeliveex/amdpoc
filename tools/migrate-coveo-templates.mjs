import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const source = process.argv[2];
if (!source) throw new Error('Pass the common-ui search/resultTemplates directory');
const styles = await readFile(path.join(source, 'css/resultTemplateStyles.html'), 'utf8');
const utilities = await readFile(path.join(source, 'utils/resultTemplateUtils.html'), 'utf8');
const fragments = new Map();
for (const text of [styles, utilities]) {
  for (const match of text.matchAll(/<template data-sly-template\.([\w]+)>([\s\S]*?)<\/template>/g)) {
    fragments.set(match[1], match[2]);
  }
}
const templates = {};
for (const name of (await readdir(source)).filter((file) => file.endsWith('.html')).sort()) {
  let text = await readFile(path.join(source, name), 'utf8');
  text = text.replace(/<sly\b[^>]*data-sly-call="\$\{[\w]+\.([\w]+)\}"[^>]*\/>/g, (_, key) => {
    if (!fragments.has(key)) throw new Error(`Unknown HTL include: ${key}`);
    return fragments.get(key);
  });
  text = text.replace(/\$\{'(\$\{raw\.[^}]+\})'\}/g, '$1');
  text = text.replace(/\$\{'([^']*)'\s*@\s*i18n\}/g, (_, label) => `__LABEL_${encodeURIComponent(label)}__`);
  text = text.replace(/\$\{currentPage\.path\}/g, '__PAGE_PATH__');
  // HTML ignores self-closing syntax on custom elements, unlike HTL.
  text = text.replace(/<(atomic-[\w-]+)\b((?:"[^"]*"|'[^']*'|[^'">])*)\/>/g, '<$1$2></$1>');
  if (/data-sly-|<sly\b/.test(text)) throw new Error(`Unconverted HTL in ${name}`);
  templates[name.replace('.html', '')] = text;
}
await writeFile(new URL('../scripts/coveo-result-templates.json', import.meta.url), `${JSON.stringify(templates, null, 2)}\n`);
console.log(`Converted ${Object.keys(templates).length} Coveo result templates`);
