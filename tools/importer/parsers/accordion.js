/* eslint-disable */
/* global WebImporter */

/**
 * Parser for accordion (boilerplate block).
 * Source: https://www.amd.com/en/solutions/ai/advancing-science.html
 * Selector: .footnotes.text
 * Model (xwalk): container "accordion" with item "accordion-item"
 *   -> summary (text), text (richtext)
 * Library convention: 2 columns, one row per item: [label | body].
 * The source is a single <details>: <summary> holds the "Footnotes" label (plus a
 * chevron icon), .footnote-details-container holds the footnote list (ol/ul/p).
 */
export default function parse(element, { document }) {
  const cells = [];
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

  const items = Array.from(element.querySelectorAll('details'));
  items.forEach((details) => {
    const summaryEl = details.querySelector(':scope > summary');
    const labelEl = summaryEl ? (summaryEl.querySelector('.label') || summaryEl) : null;
    const label = clean(labelEl ? labelEl.textContent : '') || 'Footnotes';

    const summaryFrag = document.createDocumentFragment();
    summaryFrag.appendChild(document.createComment(' field:summary '));
    summaryFrag.appendChild(document.createTextNode(label));

    // Body: the content blocks of the details panel (lists, paragraphs), without wrappers
    const bodyRoot = details.querySelector('.footnote-details-container .col')
      || details.querySelector('.footnote-details-container')
      || details;
    const bodyNodes = Array.from(bodyRoot.querySelectorAll('ol, ul, p, table'))
      .filter((n) => n !== summaryEl && !(summaryEl && summaryEl.contains(n)))
      // keep top-level blocks only (a <p> inside an <li> stays with its list)
      .filter((n, i, all) => !all.some((o) => o !== n && o.contains(n)))
      .filter((n) => clean(n.textContent));

    const bodyFrag = document.createDocumentFragment();
    if (bodyNodes.length) {
      bodyFrag.appendChild(document.createComment(' field:text '));
      bodyNodes.forEach((n) => bodyFrag.appendChild(n));
    }

    cells.push([summaryFrag, bodyFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'accordion', cells });
  element.replaceWith(block);
}
