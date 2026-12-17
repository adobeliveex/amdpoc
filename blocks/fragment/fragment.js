/*
 * Fragment Block
 * Include content on a page as a fragment.
 * https://www.aem.live/developer/block-collection/fragment
 */

import {
  decorateMain,
  moveInstrumentation,
} from '../../scripts/scripts.js';

import {
  loadSections,
} from '../../scripts/aem.js';

/**
 * Loads a fragment.
 * @param {string} path The path to the fragment
 * @returns {Promise<HTMLElement>} The root element of the fragment
 */
export async function loadFragment(path) {
  if (path && path.startsWith('/')) {
    let source = path;
    let resp = await fetch(`${path}.plain.html`);
    // local preview serves authored pages under /content (same dual lookup as nav/footer)
    if (!resp.ok && !path.startsWith('/content/')) {
      source = `/content${path}`;
      resp = await fetch(`${source}.plain.html`);
    }
    if (resp.ok) {
      const main = document.createElement('main');
      main.innerHTML = await resp.text();
      // blocks that need their published source, such as forms, read it from their section
      [...main.children].forEach((section) => { section.dataset.fragmentPath = source; });

      // reset base path for media to fragment base
      const resetAttributeBase = (tag, attr) => {
        main.querySelectorAll(`${tag}[${attr}^="./media_"]`).forEach((elem) => {
          elem[attr] = new URL(elem.getAttribute(attr), new URL(path, window.location)).href;
        });
      };
      resetAttributeBase('img', 'src');
      resetAttributeBase('source', 'srcset');

      decorateMain(main);
      await loadSections(main);
      return main;
    }
  }
  return null;
}

/**
 * @param {Element} block
 */
export default async function decorate(block) {
  const link = block.querySelector('a');
  const path = link ? link.getAttribute('href') : block.textContent.trim();
  const fragment = await loadFragment(path);
  if (fragment) {
    const fragmentSection = fragment.querySelector(':scope .section');
    if (fragmentSection) {
      block.closest('.section').classList.add(...fragmentSection.classList);
      moveInstrumentation(block, block.parentElement);
      block.closest('.fragment').replaceWith(...fragment.childNodes);
    }
  }
}
