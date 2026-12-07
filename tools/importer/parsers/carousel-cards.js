/* eslint-disable */
/* global WebImporter */

/**
 * Parser for carousel-cards variant. Base: carousel.
 * Sources: https://www.amd.com/en/solutions/ai.html,
 *   https://www.amd.com/en/solutions/ai/advancing-science.html, .../silo-ai.html
 * Selectors:
 *   .carousel.panelcontainer  (article.glide__slide > article.card teasers)
 *   .relatedContent           (Silo "Latest News": ul.glide__slides > li.glide__slide >
 *                              .card.related-content-card blog cards with a date)
 * Model (xwalk): container "carousel-cards" with item "carousel-cards-slide"
 *   -> image (reference, imageAlt collapsed), text (richtext)
 * Each slide row: [image | text (linked title heading, description, CTA link)].
 * Related-content cards: [image | linked H3 title, date, description].
 * Glide controls (arrows, bullets, play/pause), glide clones, repeated slides (the same card
 * authored again at the end of the list) and YouTube play-button overlays are ignored.
 */
export default function parse(element, { document }) {
  const cells = [];

  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
  // visible text only: drop screen-reader-only spans and UserWay "Empty heading" markers
  const visibleText = (el) => {
    if (!el) return '';
    const copy = el.cloneNode(true);
    copy.querySelectorAll('.sr-only, .visually-hidden, .data-uw-rm-autofix-hide').forEach((n) => n.remove());
    return clean(copy.textContent.replace(/Empty heading/g, ''));
  };
  // card image, never the YouTube play-button overlay (inline SVG data URI)
  const cardImage = (card, selector) => Array.from(card.querySelectorAll(selector))
    .find((i) => !i.closest('.yt-play-button') && !/^data:/i.test(i.getAttribute('src') || '')) || null;

  // Real slides only (skip any glide clones the runtime may have injected)
  const slides = Array.from(element.querySelectorAll('.glide__slides > .glide__slide'))
    .filter((s) => !s.classList.contains('glide__slide--clone'));

  const seen = new Set();

  slides.forEach((slide) => {
    const related = slide.querySelector('.related-content-card');
    if (related) {
      const imageFrag = document.createDocumentFragment();
      const img = cardImage(related, '.card-img-top img, img');
      if (img) {
        imageFrag.appendChild(document.createComment(' field:image '));
        imageFrag.appendChild(img.closest('picture') || img);
      }

      const textNodes = [];
      const titleEl = related.querySelector('.card-title');
      const titleLink = titleEl ? titleEl.querySelector('a[href]') : null;
      const href = (titleLink && titleLink.getAttribute('href'))
        || ((related.querySelector('a[href]') || { getAttribute: () => null }).getAttribute('href'));
      const titleText = visibleText(titleLink || titleEl);
      const key = `${titleText}|${href || ''}`;
      if (titleText && seen.has(key)) return;
      seen.add(key);
      if (titleText) {
        const h = document.createElement('h3');
        if (href) {
          const a = document.createElement('a');
          a.href = href;
          a.textContent = titleText;
          h.appendChild(a);
        } else {
          h.textContent = titleText;
        }
        textNodes.push(h);
      }
      const date = visibleText(related.querySelector('.card-date'));
      if (date) {
        const p = document.createElement('p');
        p.textContent = date;
        textNodes.push(p);
      }
      const desc = visibleText(related.querySelector('.card-text'));
      if (desc) {
        const p = document.createElement('p');
        p.textContent = desc;
        textNodes.push(p);
      }

      const textFrag = document.createDocumentFragment();
      if (textNodes.length) {
        textFrag.appendChild(document.createComment(' field:text '));
        textNodes.forEach((n) => textFrag.appendChild(n));
      }
      if (!img && !textNodes.length) return;
      cells.push([imageFrag, textFrag]);
      return;
    }

    const card = slide.querySelector('article.card') || slide;

    // Column 1: image
    const imageFrag = document.createDocumentFragment();
    const img = cardImage(card, '.horzimage img, .card-img-top img, .cmp-image img');

    // Column 2: text
    const textNodes = [];
    const titleEl = card.querySelector('.card-title');
    const titleLink = titleEl ? titleEl.querySelector('a[href]') : null;
    const imageLink = card.querySelector('a.card-image-link');
    const href = (titleLink && titleLink.getAttribute('href'))
      || (imageLink && imageLink.getAttribute('href'))
      || null;
    const titleText = titleLink
      ? clean(titleLink.textContent)
      : (titleEl ? clean(titleEl.textContent.replace(/Empty heading/g, '')) : '');

    // the same card authored twice (e.g. first slide repeated at the end): keep the first
    const key = `${titleText}|${href || ''}|${img ? img.getAttribute('src') : ''}`;
    if (titleText && seen.has(key)) return;
    seen.add(key);

    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      const picture = img.closest('picture');
      imageFrag.appendChild(picture || img);
    }

    if (titleText) {
      const h = document.createElement(titleEl && /^H[1-6]$/.test(titleEl.tagName) ? titleEl.tagName.toLowerCase() : 'h3');
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = titleText;
        h.appendChild(a);
      } else {
        h.textContent = titleText;
      }
      textNodes.push(h);
    }

    const descEl = card.querySelector('.card-text');
    if (descEl) {
      const blocks = Array.from(descEl.querySelectorAll(':scope > p, :scope > ul, :scope > ol'));
      if (blocks.length) {
        blocks.forEach((p) => { if (clean(p.textContent)) textNodes.push(p); });
      } else if (clean(descEl.textContent)) {
        const p = document.createElement('p');
        p.innerHTML = descEl.innerHTML.trim();
        textNodes.push(p);
      }
    }

    card.querySelectorAll('.card-links a[href]').forEach((cta) => {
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

  const block = WebImporter.Blocks.createBlock(document, { name: 'carousel-cards', cells });
  element.replaceWith(block);
}
