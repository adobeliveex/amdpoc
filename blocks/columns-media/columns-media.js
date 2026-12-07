import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Columns media: one row, text cell + image cell side by side (either order).
 * The image cell is the cell holding only a picture; it is vertically centred.
 * @param {Element} block
 */
export default function decorate(block) {
  const firstRow = block.firstElementChild;
  const cols = firstRow ? [...firstRow.children] : [];
  block.classList.add(`columns-media-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    row.classList.add('columns-media-row');
    [...row.children].forEach((col, idx) => {
      col.classList.add('columns-media-col');
      const pic = col.querySelector('picture');
      if (pic && !col.textContent.trim()) {
        col.classList.add('columns-media-img-col');
        if (idx === 0) row.classList.add('columns-media-img-first');
      } else {
        col.classList.add('columns-media-text-col');
      }
    });
  });

  block.querySelectorAll('.columns-media-img-col picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    // full-bleed images span the whole viewport on desktop, so request a wider rendition
    const desktopWidth = block.classList.contains('full-bleed') ? '2000' : '1200';
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ media: '(min-width: 900px)', width: desktopWidth }, { width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}
