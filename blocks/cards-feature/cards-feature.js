import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const ICON_MAX_WIDTH = 128;

/** A paragraph whose only content is one link. */
function isLinkOnly(el) {
  if (!el || el.tagName !== 'P') return false;
  const links = el.querySelectorAll('a');
  return links.length === 1 && el.textContent.trim() === links[0].textContent.trim();
}

/** Small images (icons) sit inline above the eyebrow; larger ones are cover images. */
function classifyImage(li, img) {
  const set = (isIcon) => {
    li.classList.toggle('cards-feature-has-icon', isIcon);
    li.classList.toggle('cards-feature-has-cover', !isIcon);
  };
  // SVGs are always icons; raster images are classified by intrinsic width
  if (/\.svg$/i.test(new URL(img.src, window.location.href).pathname)) {
    set(true);
    return;
  }
  const apply = () => {
    const w = img.naturalWidth || parseInt(img.getAttribute('width'), 10) || 0;
    set(w > 0 && w <= ICON_MAX_WIDTH);
  };
  set(false);
  if (img.complete) apply();
  else img.addEventListener('load', apply, { once: true });
}

/**
 * Feature cards: one row per card, [image or icon (may be empty), text].
 * Text: optional eyebrow paragraph, heading, description, optional CTA link.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);

    [...li.children].forEach((div) => {
      if (div.querySelector('picture') && !div.textContent.trim()) {
        div.className = 'cards-feature-card-image';
      } else if (!div.textContent.trim() && !div.querySelector('img')
        // keep empty cells the Universal Editor binds a field to (e.g. a new card's text)
        && !div.hasAttribute('data-aue-prop') && !div.hasAttribute('data-richtext-prop')) {
        div.remove();
      } else {
        div.className = 'cards-feature-card-body';
      }
    });
    if (!li.querySelector('.cards-feature-card-image')) li.classList.add('cards-feature-text-only');

    const body = li.querySelector('.cards-feature-card-body');
    if (body) {
      // eyebrow: a short paragraph directly before the first heading
      const heading = body.querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6');
      const prev = heading?.previousElementSibling;
      if (prev && prev.tagName === 'P' && !prev.querySelector('a, picture')) {
        prev.classList.add('cards-feature-eyebrow');
      }
      if (heading) heading.classList.add('cards-feature-title');

      // trailing link-only paragraph(s): the card CTA
      let el = body.lastElementChild;
      const ctas = [];
      while (isLinkOnly(el) && el !== heading) {
        ctas.unshift(el);
        el = el.previousElementSibling;
      }
      if (ctas.length && body.children.length > ctas.length) {
        ctas.forEach((p) => {
          p.classList.add('cards-feature-cta');
          p.querySelector('a').classList.add('cards-feature-cta-link');
        });
        li.classList.add('cards-feature-has-cta');
      }
    }
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    let target = img;
    if (url.origin === window.location.origin && !/\.svg$/i.test(url.pathname)) {
      const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
      target = optimized.querySelector('img');
      moveInstrumentation(img, target);
      img.closest('picture').replaceWith(optimized);
    }
    classifyImage(target.closest('li'), target);
  });

  const count = ul.children.length;
  let perRow = 3;
  if (count === 1) perRow = 1;
  else if (count === 2 || count === 4) perRow = 2;
  block.classList.add(`cards-feature-${perRow}-up`);
  block.textContent = '';
  block.append(ul);
}
