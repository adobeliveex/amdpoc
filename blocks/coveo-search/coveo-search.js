import { readConfig, showError } from '../../scripts/coveo.js';
import { loadWidget } from '../../scripts/widget.js';

const configurations = new WeakMap();

export default async function decorate(block) {
  try {
    if (!block.querySelector('atomic-search-interface')) configurations.set(block, readConfig(block));
    await loadWidget(block, '/widgets/search/search.html', configurations.get(block) || {});
  } catch (error) {
    if (error.name !== 'AbortError') showError(block, error);
  }
}
