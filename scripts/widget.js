import { buildBlock } from './aem.js';

const instances = new WeakMap();
const active = new Set();
const resources = new Map();
let observer;

export function loadResource(tag, attributes) {
  const url = attributes.src || attributes.href;
  if (!resources.has(url)) {
    resources.set(url, new Promise((resolve, reject) => {
      const node = document.createElement(tag);
      Object.assign(node, attributes);
      let timeout;
      const finish = (error) => {
        clearTimeout(timeout);
        node.onload = null;
        node.onerror = null;
        if (error) {
          node.remove();
          resources.delete(url);
          reject(error);
        } else resolve();
      };
      timeout = setTimeout(() => finish(new Error(`Resource loading timed out: ${url}`)), 30000);
      node.onload = () => finish();
      node.onerror = () => finish(new Error(`Resource failed to load: ${url}`));
      document.head.append(node);
    }));
  }
  return resources.get(url);
}

export function parseWidgetURL(href) {
  const url = new URL(href, window.location.href);
  if (!['http:', 'https:'].includes(url.protocol)
    || !/^\/widgets\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)+[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(url.pathname)) {
    throw new Error('Invalid widget URL');
  }
  const parts = url.pathname.split('/');
  const name = parts.at(-1).slice(0, -5);
  if (parts.at(-2) !== name) throw new Error('Widget folder and file name must match');
  return {
    name,
    path: url.pathname.slice(0, -5),
    parameters: Object.fromEntries(url.searchParams),
  };
}

export function disposeWidget(widget) {
  const instance = instances.get(widget);
  if (!instance) return;
  instance.controller.abort();
  instance.cleanup?.();
  instance.parameters?.forEach(([key, previous]) => {
    if (previous === undefined) delete widget.dataset[key];
    else widget.dataset[key] = previous;
  });
  active.delete(instance);
  instances.delete(widget);
  if (!active.size) {
    observer?.disconnect();
    observer = undefined;
  }
}

function observe(instance) {
  if (!observer) {
    observer = new MutationObserver(() => {
      active.forEach((entry) => {
        const removed = entry.root && entry.root.parentElement !== entry.widget;
        if (!entry.widget.isConnected || removed) {
          disposeWidget(entry.widget);
        }
      });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
  active.add(instance);
}

export function loadWidget(widget, href, options = {}) {
  const definition = parseWidgetURL(href);
  const signature = JSON.stringify([definition, options]);
  const existing = instances.get(widget);
  const intact = !existing?.root || existing.root.parentElement === widget;
  if (existing?.signature === signature && intact) {
    return existing.promise;
  }
  disposeWidget(widget);
  const instance = { widget, signature, controller: new AbortController() };
  const { signal } = instance.controller;
  instances.set(widget, instance);
  observe(instance);
  instance.promise = (async () => {
    const base = `${window.hlx?.codeBasePath || ''}${definition.path}`;
    const response = await fetch(`${base}.html`, { signal });
    if (!response.ok) throw new Error(`Widget HTML request failed (${response.status})`);
    const markup = await response.text();
    signal.throwIfAborted();
    const template = document.createElement('template');
    template.innerHTML = markup;
    if (!template.content.firstElementChild) throw new Error('Widget HTML is empty');
    widget.replaceChildren(template.content);
    instance.root = widget.firstElementChild;
    widget.dataset.widgetName = definition.name;
    delete widget.dataset.coveoError;
    instance.parameters = [];
    Object.entries(definition.parameters).forEach(([key, value]) => {
      if (!/^[a-z][a-zA-Z0-9]*$/.test(key) || ['blockName', 'blockStatus', 'widgetName'].includes(key)) {
        throw new Error(`Invalid widget parameter: ${key}`);
      }
      instance.parameters.push([key, widget.dataset[key]]);
      widget.dataset[key] = value;
    });
    let timeout;
    const decoration = Promise.all([
      loadResource('link', { rel: 'stylesheet', href: `${base}.css` }),
      import(`${base}.js`),
    ]);
    const deadline = new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(new Error('Widget module loading timed out')), 30000);
    });
    const [, module] = await Promise.race([decoration, deadline])
      .finally(() => clearTimeout(timeout));
    signal.throwIfAborted();
    if (typeof module.default !== 'function') throw new Error('Widget requires a decorate function');
    instance.cleanup = await module.default(widget, { options, signal });
    if (signal.aborted) instance.cleanup?.();
  })().catch((error) => {
    if (instances.get(widget) === instance) disposeWidget(widget);
    throw error;
  });
  return instance.promise;
}

export function buildWidgetAutoBlocks(main) {
  main.querySelectorAll('a[href*="/widgets/"]').forEach((link) => {
    if (link.closest('.widget, .block')) return;
    const paragraph = link.parentElement;
    if (paragraph.tagName !== 'P' || paragraph.children.length !== 1
      || paragraph.textContent.trim() !== link.textContent.trim()) return;
    // Invalid widget links remain links; direct widget blocks report invalid inputs.
    if (!/^\/widgets\/.*\.html$/.test(new URL(link.href).pathname)) return;
    const widget = buildBlock('widget', { elems: [link.cloneNode(true)] });
    [...paragraph.attributes].filter((attribute) => attribute.name.startsWith('data-aue-'))
      .forEach((attribute) => widget.setAttribute(attribute.name, attribute.value));
    paragraph.replaceWith(widget);
  });
}

export function buildSearchSections(main) {
  main.querySelectorAll(':scope > div').forEach((section) => {
    const metadata = section.querySelector('.section-metadata');
    const searchSection = [...(metadata?.children || [])].some((row) => row.children[0]?.textContent.trim() === 'style'
      && row.children[1]?.textContent.split(',').map((style) => style.trim()).includes('search-section'));
    if (!searchSection || section.querySelector('.coveo-search, a[href*="/widgets/search/"]')
      || section.querySelector('[data-widget-name="search"]')) return;
    const link = document.createElement('a');
    link.href = '/widgets/search/search.html';
    link.textContent = link.getAttribute('href');
    section.insertBefore(buildBlock('widget', { elems: [link] }), metadata);
  });
}
