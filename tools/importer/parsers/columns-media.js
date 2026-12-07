/* eslint-disable */
/* global WebImporter */

/**
 * Parser for columns-media variant. Base: columns.
 * Sources: https://www.amd.com/en/solutions/ai.html,
 *   https://www.amd.com/en/solutions/ai/silo-ai.html
 * Selectors:
 *   #challenge .columns.parbase.amd-flex-align-middle            (default: text | image)
 *   .slab-middle > .cmp-container                                 (option "full-bleed")
 *   #container-431f93a663 .columns.parbase:has(picture):not(:has(h4)),
 *   #container-7bbb6bd58e .columns.parbase                        (option "narrow-image")
 * Model (xwalk): columns block (columns/rows + classes) -> no field hints in cells.
 * One row, two columns, in source order: [text | image] or [image | text].
 * Text: eyebrow, heading(s), paragraphs/lists, CTA buttons.
 * The source may split the title into two H2s, the second highlighted teal; they are
 * merged into one H2 with a line break and the teal part wrapped in <em>.
 *
 * full-bleed: the band container's own background photo (.cmp-container__image) is the row
 *   image; it fills the empty column of the container's inner .columns row, so the
 *   image/text order follows the source (empty left column => image left).
 * narrow-image: the image sits in the narrower bootstrap column (e.g. col-md-5 vs col-md-7).
 *   A single wrapping column (col-md-10) around the real two-column row is unwrapped.
 */
function colSpan(col) {
  const m = (col.className || '').match(/\bcol-(?:(?:sm|md|lg|xl|xxl)-)?(\d{1,2})\b/);
  return m ? Number(m[1]) : 0;
}

export default function parse(element, { document }) {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

  // full-bleed band: element is the band container itself, its photo is the row image
  const bandImage = element.matches('.cmp-container')
    ? element.querySelector(':scope > .cmp-container__image img')
    : null;
  const bandColumns = bandImage
    ? element.querySelector(':scope > .cmp-container__content .columns.parbase')
    : null;

  let row = (bandColumns || element).querySelector(':scope > .row') || bandColumns || element;
  // A single wrapping column around a nested two-column row (Silo narrow-image rows)
  let unwrapped = false;
  if (!bandImage && row.children.length === 1) {
    const inner = row.children[0].querySelector('.columns.parbase > .row');
    if (inner && inner.children.length >= 2) {
      row = inner;
      unwrapped = true;
    }
  }
  const cols = Array.from(row.children);

  const cells = [];
  const rowCells = [];
  let imageCol = null;
  let textCol = null;

  cols.forEach((col) => {
    const frag = document.createDocumentFragment();
    let hasContent = false;

    // image column
    const img = col.querySelector('.cmp-image img');
    const textComps = Array.from(col.querySelectorAll('.text'));

    if (img && !textComps.length) {
      frag.appendChild(img.closest('picture') || img);
      rowCells.push(frag);
      imageCol = col;
      return;
    }

    // full-bleed: the empty column is where the band photo shows
    if (bandImage && !img && !textComps.length && !clean(col.textContent)) {
      frag.appendChild(bandImage.closest('picture') || bandImage);
      rowCells.push(frag);
      imageCol = col;
      return;
    }

    let heading = null;
    textComps.forEach((comp) => {
      const eyebrow = comp.querySelector(':scope > p.text-eyebrow');
      if (eyebrow && clean(eyebrow.textContent)) {
        const p = document.createElement('p');
        p.textContent = clean(eyebrow.textContent);
        frag.appendChild(p);
        hasContent = true;
      }
      const cmpText = comp.querySelector('.cmp-text');
      if (!cmpText) return;
      Array.from(cmpText.children).forEach((child) => {
        if (!clean(child.textContent)) return;
        if (/^H[1-6]$/.test(child.tagName)) {
          // teal highlight: source span, or <em> when amd-cleanup already converted it (dark pages)
          const highlighted = !!child.querySelector('.text-teal, em');
          const text = clean(child.textContent);
          if (!heading) {
            heading = document.createElement(child.tagName.toLowerCase());
            frag.appendChild(heading);
          } else {
            heading.appendChild(document.createElement('br'));
          }
          if (highlighted) {
            const em = document.createElement('em');
            em.textContent = text;
            heading.appendChild(em);
          } else {
            heading.appendChild(document.createTextNode(text));
          }
        } else {
          heading = null;
          frag.appendChild(child);
        }
        hasContent = true;
      });
    });

    // CTA buttons (AEM button components next to the text)
    col.querySelectorAll('.button a[href]').forEach((cta) => {
      if (cta.closest('.text')) return;
      const label = clean(cta.textContent);
      if (!label) return;
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = cta.getAttribute('href');
      a.textContent = label;
      p.appendChild(a);
      frag.appendChild(p);
      hasContent = true;
    });

    if (img) {
      frag.appendChild(img.closest('picture') || img);
      hasContent = true;
    }

    if (hasContent) {
      rowCells.push(frag);
      if (!textCol) textCol = col;
    }
  });

  // Fixed two-column row: pad when a column is missing
  while (rowCells.length < 2) rowCells.push('');
  cells.push(rowCells);

  let name = 'columns-media';
  if (bandImage && bandColumns) {
    name = 'columns-media (full-bleed)';
  } else if (unwrapped && imageCol && textCol && colSpan(imageCol) && colSpan(imageCol) < colSpan(textCol)) {
    name = 'columns-media (narrow-image)';
  }

  const block = WebImporter.Blocks.createBlock(document, { name, cells });
  element.replaceWith(block);
}
