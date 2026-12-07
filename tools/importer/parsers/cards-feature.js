/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-feature variant. Base: cards.
 * Sources: https://www.amd.com/en/solutions/ai.html,
 *   https://www.amd.com/en/solutions/ai/advancing-science.html, .../silo-ai.html
 * Selectors:
 *   #why-amd .columns.parbase.amd-flex-align-stretch-bg      (text-only panels)
 *   #development .columns.parbase.amd-flex-align-stretch     (font-icon cards + CTA button)
 *   #get-started .columns.parbase.amd-flex-align-stretch     (ebook cover cards + CTA button)
 *   #container-40f409a497 / #container-431f93a663 .columns.parbase:has(h4)  (plain text items)
 *   #container-a7367ad98e .columns.parbase:has(h4)           (plain, image on top; the card
 *     row is nested in a single col-md-10 wrapper column)
 * Model (xwalk): container "cards-feature" (classes: "" | "plain") with item
 *   "cards-feature-card" -> image (reference, imageAlt collapsed), text (richtext)
 * Each card row: [image | text]. Image cell is left empty for text-only / font-icon cards.
 * Text: eyebrow paragraph, heading (h3), description paragraphs (links kept), CTA link.
 * Option "plain" when no card container carries a panel fill class.
 */
export default function parse(element, { document }) {
  const cells = [];

  // One card per bootstrap column (column class varies: "" or "col-xl-5"),
  // each holding one AEM container.
  let row = element.querySelector(':scope > .row') || element;
  // A single wrapping column (e.g. col-md-10) around the real card row (Silo AI products band)
  if (row.children.length === 1) {
    const inner = row.children[0].querySelector('.columns.parbase > .row');
    if (inner && inner.children.length >= 2) row = inner;
  }
  const cards = Array.from(row.children)
    .map((col) => col.querySelector('.cmp-container'))
    .filter(Boolean);

  // Option "plain": filled panels carry an inline-style class on the card container
  // (class="cmp-container background-color:rgba(17, 17, 18, 1);"); none of them => no panel.
  const hasPanel = (card) => Array.from(card.classList).some((c) => c.startsWith('background-color:'));
  const plain = cards.length > 0 && !cards.some(hasPanel);

  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

  cards.forEach((card) => {
    // Column 1: cover image; font-awesome icons have no image asset -> empty cell
    const imageFrag = document.createDocumentFragment();
    const img = card.querySelector('.cmp-image img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      const picture = img.closest('picture');
      imageFrag.appendChild(picture || img);
    }

    // Column 2: text
    const textNodes = [];
    // a card may split its title and description over several text components
    card.querySelectorAll('.text').forEach((textComp) => {
      const eyebrow = textComp.querySelector('p.text-eyebrow');
      if (eyebrow && clean(eyebrow.textContent)) {
        const p = document.createElement('p');
        p.textContent = clean(eyebrow.textContent);
        textNodes.push(p);
      }
      const cmpText = textComp.querySelector('.cmp-text');
      if (cmpText) {
        Array.from(cmpText.children).forEach((child) => {
          if (!clean(child.textContent)) return;
          if (/^H[1-6]$/.test(child.tagName)) {
            // card titles are h4 in the source; h3 keeps the outline under the section H2
            const h = document.createElement('h3');
            h.innerHTML = child.innerHTML.trim();
            textNodes.push(h);
          } else {
            textNodes.push(child);
          }
        });
      }
    });

    card.querySelectorAll('.button a[href]').forEach((cta) => {
      const label = clean(cta.textContent);
      if (!label) return;
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = cta.getAttribute('href');
      a.textContent = label;
      p.appendChild(a);
      textNodes.push(p);
    });

    const textFrag = document.createDocumentFragment();
    if (textNodes.length) {
      textFrag.appendChild(document.createComment(' field:text '));
      textNodes.forEach((n) => textFrag.appendChild(n));
    }

    if (!img && !textNodes.length) return;
    cells.push([imageFrag, textFrag]);
  });

  const name = plain ? 'cards-feature (plain)' : 'cards-feature';
  const block = WebImporter.Blocks.createBlock(document, { name, cells });
  element.replaceWith(block);
}
