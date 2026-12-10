import { element, json, showError } from '../../scripts/coveo.js';

export function buildSort(options) {
  const expressions = json(options.expressions, []);
  if (!Array.isArray(expressions) || !expressions.length) throw new Error('Sort requires expressions');
  return element('atomic-sort-dropdown', {}, expressions.map((sort) => {
    if (!sort.label || !sort.expression) throw new Error('Sort requires label and expression');
    return element('atomic-sort-expression', { label: sort.label, expression: sort.expression });
  }));
}

export default function decorate(block) {
  if (!block.closest('.section')?.querySelector('.coveo-search, .widget, .coveo-search-widget')) {
    showError(block, new Error('Place sorting in a section with Coveo Search'));
  }
}
