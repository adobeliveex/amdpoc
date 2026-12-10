import { loadWidget } from '../../scripts/widget.js';
import { showError } from '../../scripts/coveo.js';

export default async function decorate(widget) {
  try {
    const source = widget.querySelector('a[href]');
    const href = source?.href || widget.dataset.widgetSource;
    if (!href) throw new Error('Widget requires a source link');
    widget.dataset.widgetSource = href;
    await loadWidget(widget, href);
  } catch (error) {
    if (error.name !== 'AbortError') showError(widget, error, 'This widget is unavailable.');
  }
}
