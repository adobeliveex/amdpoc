/* eslint-disable max-classes-per-file -- Shared custom element lifecycle. */
import { ATOMIC_BASE, element } from './coveo.js';

export function resultField(result, field) {
  return result[field] ?? result.raw?.[field] ?? '';
}

export function matchesConditions(result, conditions) {
  if (!Array.isArray(conditions)) throw new Error('Result conditions must be an array');
  return conditions.every((condition) => {
    const {
      field, type, pattern, regexFlag,
    } = condition;
    if (!field || typeof pattern !== 'string') throw new Error('Invalid result condition');
    const patterns = {
      startsWith: `^${pattern}`,
      contains: pattern,
      notcontains: `^(?!.*${pattern}).*$`,
      endsWith: `${pattern}$`,
    };
    if (!Object.hasOwn(patterns, type)) throw new Error('Invalid result condition type');
    return new RegExp(patterns[type], regexFlag).test(resultField(result, field));
  });
}

export function resultURL(value) {
  const url = new URL(value, window.location.href);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported result URL');
  return url;
}

export function relatedFiles(value, language) {
  return String(value).split(';').map((item) => item.trim()).filter(Boolean)
    .map((item) => {
      const url = resultURL(item);
      const filename = url.searchParams.get('filename') || decodeURIComponent(url.pathname.split('/').pop());
      if (url.hostname.endsWith('.amd.com') && url.pathname.startsWith('/en/')) {
        url.pathname = url.pathname.replace('/en/', `/${language}/`);
      }
      return { url, filename };
    });
}

function icon(markup) {
  if (!markup) return '';
  const svg = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
  const tags = new Set(['svg', 'path', 'g', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
  const attributes = new Set(['xmlns', 'viewBox', 'width', 'height', 'd', 'fill', 'stroke', 'stroke-width', 'part', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points', 'rx', 'ry', 'transform']);
  if (svg.localName !== 'svg' || [svg, ...svg.querySelectorAll('*')].some((node) => !tags.has(node.localName)
    || [...node.attributes].some((attribute) => !attributes.has(attribute.name)))) {
    throw new Error('Unsupported button icon');
  }
  return svg;
}

class ResultWidget extends HTMLElement {
  async connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;
    try {
      const { resultContext } = await import(`${ATOMIC_BASE}/index.esm.js`);
      const context = await resultContext(this);
      this.render(context.result || context);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Coveo result widget failed', error);
      const alert = element('span', { role: 'alert' }, ['Result details unavailable']);
      if (this.shadowRoot) this.shadowRoot.replaceChildren(alert);
      else this.replaceChildren(alert);
    }
  }
}

class AdvancedCondition extends ResultWidget {
  render(result) {
    if (!matchesConditions(result, JSON.parse(this.getAttribute('conditions')).conditions)) this.remove();
  }
}

class RelatedFiles extends ResultWidget {
  render(result) {
    const language = document.documentElement.lang || 'en';
    const root = this.attachShadow({ mode: 'open' });
    relatedFiles(resultField(result, this.getAttribute('field')), language).forEach(({ url, filename }) => {
      root.append(element('atomic-result-badge', {}, [
        element('atomic-result-link', { 'href-template': url.href }, [
          element('atomic-text', { value: filename }),
        ]),
      ]));
    });
  }
}

class ResultButton extends ResultWidget {
  render(result) {
    const root = this.attachShadow({ mode: 'open' });
    root.append(element('style', {}, [`
      :host { display:block; position:relative; }
      [part~="coveo-button-container"] { display:flex; margin-bottom:var(--atomic-padding); }
      [part~="button"] { background:var(--atomic-primary); color:#fff; border:1px solid;
        font:inherit; font-size:14px; padding:12px 15px; cursor:pointer; text-decoration:none; }
      [part~="button"]:hover { background:#fff; color:var(--atomic-primary); }
      [part~="fullwidth"] { width:100%; text-align:center; }
      svg { height:1em; width:1em; fill:currentcolor; }
      [role="status"] { display:block; }
    `]));
    const type = this.getAttribute('button-type') || 'generic';
    const label = resultField(result, this.getAttribute('button-label-field'))
      || this.getAttribute('button-label') || 'More information';
    const attributes = { part: `button ${this.getAttribute('button-style') || ''}` };
    if (type === 'generic') {
      const value = resultField(result, this.getAttribute('button-link-field'));
      if (!value) throw new Error('Missing result button URL');
      attributes.href = resultURL(String(value)).href;
      attributes.target = this.getAttribute('button-target') || '_self';
      attributes.rel = 'noopener noreferrer';
    } else if (type !== 'copy') throw new Error('Invalid result button type');
    const button = element(type === 'copy' ? 'button' : 'a', attributes, [
      icon(this.getAttribute('button-left-icon')), element('span', {}, [String(label)]),
      icon(this.getAttribute('button-right-icon') || this.getAttribute('button-icon')),
    ]);
    const status = element('span', { role: 'status', 'aria-live': 'polite' });
    button.addEventListener('click', async (event) => {
      event.stopPropagation();
      if (type !== 'copy') return;
      try {
        await navigator.clipboard.writeText(String(resultField(result, this.getAttribute('copy-field'))));
        status.textContent = this.getAttribute('success-text') || 'Copied!';
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Could not copy result text', error);
        status.textContent = this.getAttribute('failure-text') || 'Failed to copy';
      }
      setTimeout(() => { status.textContent = ''; }, 2500);
    });
    root.append(element('div', { part: 'coveo-button-container' }, [button]), status);
  }
}

[
  ['atomic-button', ResultButton],
  ['atomic-related-files', RelatedFiles],
  ['atomic-field-advanced-condition', AdvancedCondition],
].forEach(([name, implementation]) => {
  if (!customElements.get(name)) customElements.define(name, implementation);
});
