/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-banner variant. Base: hero.
 * Sources: https://www.amd.com/en/developer.html, driver/download pages,
 *   https://www.amd.com/en/solutions/ai.html (video hero),
 *   https://www.amd.com/en/solutions/ai/advancing-science.html, .../silo-ai.html
 * Selectors: .cmp-container:has(> .cmp-container__content.bkgGradient),
 *   .cmp-container:has(> .cmp-container__image.cover):has(.breadcrumb)
 *     (text in .hero-content-background; Silo has no .bkgGradient wrapper, same output),
 *   #container-b7cca017eb (fixed-parallax photo band, H2 + paragraph -> option "centered")
 * Model (xwalk): hero-banner -> image (reference, imageAlt collapsed), text (richtext),
 *   video (aem-content, optional)
 * Rows: [background image], [optional eyebrow + title + subtitle + optional CTA],
 *   [optional background video link] (only when the source has .cmp-container__video)
 */
const SOURCE_ORIGIN = 'https://www.amd.com';

function absoluteUrl(src) {
  try {
    return new URL(src, SOURCE_ORIGIN).href;
  } catch (e) {
    return src;
  }
}

export default function parse(element, { document }) {
  const cells = [];

  // Row 1: background image
  const img = element.querySelector(':scope > .cmp-container__image img')
    || element.querySelector('.cmp-container__image img');
  // Optional background video (solutions pages): its poster is the hero image
  const videoEl = element.querySelector('.cmp-container__video video');
  const videoSource = videoEl
    ? (videoEl.querySelector('source[src]') || (videoEl.getAttribute('src') ? videoEl : null))
    : null;
  const videoSrc = videoSource ? videoSource.getAttribute('src') : '';
  const imageFrag = document.createDocumentFragment();
  if (img) {
    imageFrag.appendChild(document.createComment(' field:image '));
    const picture = img.closest('picture');
    imageFrag.appendChild(picture || img);
  } else if (videoEl && videoEl.getAttribute('poster')) {
    const poster = document.createElement('img');
    poster.src = absoluteUrl(videoEl.getAttribute('poster'));
    poster.alt = '';
    imageFrag.appendChild(document.createComment(' field:image '));
    imageFrag.appendChild(poster);
  }
  cells.push([imageFrag]);

  // Row 2: text (heading, subtitle, CTAs)
  const content = element.querySelector('.hero-content-background')
    || element.querySelector('.cmp-container__content');
  const textFrag = document.createDocumentFragment();
  if (content) {
    // Optional breadcrumb trail above the H1 (download/support pages)
    // (solutions pages place it beside, not inside, the text container)
    const breadcrumb = content.querySelector('.cmp-breadcrumb, nav[class*="breadcrumb"]')
      || element.querySelector('.cmp-breadcrumb, nav[class*="breadcrumb"]');
    let breadcrumbList = null;
    if (breadcrumb) {
      breadcrumbList = document.createElement('ul');
      breadcrumb.querySelectorAll('a[href]').forEach((link) => {
        let label = link.textContent.replace(/\s+/g, ' ').trim();
        if (!label) {
          // icon-only link (e.g. Home): use the icon title / aria-label
          const titled = link.querySelector('[title]');
          label = (titled && titled.getAttribute('title'))
            || link.getAttribute('aria-label')
            || link.getAttribute('title')
            || '';
        }
        if (!label) return;
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = link.getAttribute('href');
        a.textContent = label;
        li.appendChild(a);
        breadcrumbList.appendChild(li);
      });
      // current page (unlinked last crumb)
      const active = breadcrumb.querySelector('.cmp-breadcrumb__item--active, [aria-current="page"]');
      const activeText = active ? active.textContent.replace(/\s+/g, ' ').trim() : '';
      if (activeText && !(active.querySelector('a[href]'))) {
        const li = document.createElement('li');
        li.textContent = activeText;
        breadcrumbList.appendChild(li);
      }
      if (!breadcrumbList.children.length) breadcrumbList = null;
    }

    const isInBreadcrumb = (node) => !!(breadcrumb && breadcrumb.contains(node));
    const heading = content.querySelector('h1, h2');
    // Optional eyebrow above the H1 (solutions pages: p.pre-title)
    const preTitle = content.querySelector('p.pre-title');
    const subtitle = Array.from(content.querySelectorAll('p.sub-title, p.title, p'))
      .find((p) => !isInBreadcrumb(p) && p !== preTitle) || null;
    const ctas = Array.from(content.querySelectorAll('a[href]')).filter((a) => !isInBreadcrumb(a));
    const preTitleText = preTitle ? preTitle.textContent.replace(/\s+/g, ' ').trim() : '';
    if (breadcrumbList || preTitleText || heading || subtitle || ctas.length) {
      textFrag.appendChild(document.createComment(' field:text '));
      if (breadcrumbList) textFrag.appendChild(breadcrumbList);
      if (preTitleText) {
        const p = document.createElement('p');
        p.textContent = preTitleText;
        textFrag.appendChild(p);
      }
      if (heading) textFrag.appendChild(heading);
      if (subtitle) {
        const p = document.createElement('p');
        p.innerHTML = subtitle.innerHTML.trim();
        textFrag.appendChild(p);
      }
      ctas.forEach((a) => {
        const p = document.createElement('p');
        const link = document.createElement('a');
        link.href = a.getAttribute('href');
        link.textContent = a.textContent.trim();
        p.appendChild(link);
        textFrag.appendChild(p);
      });
    }
  }
  cells.push([textFrag]);

  // Option "centered": a full-width photo band (Silo AI "together we advance_AI") is a
  // fixed-parallax container with its photo + centered H2/paragraph, and no H1/breadcrumb.
  // Heroes with an H1 or a breadcrumb (all page heroes) keep the default block.
  const parent = element.parentElement;
  const centered = !!(parent && parent.matches('.fixed-parallax')
    && img && !element.querySelector('h1')
    && !element.querySelector('.cmp-breadcrumb, nav[class*="breadcrumb"]'));

  // Row 3 (optional): background video as a link to the asset
  if (videoSrc) {
    const videoUrl = absoluteUrl(videoSrc);
    const videoFrag = document.createDocumentFragment();
    videoFrag.appendChild(document.createComment(' field:video '));
    const a = document.createElement('a');
    a.href = videoUrl;
    // the field value is the href; a short label keeps the cell readable
    a.textContent = 'Background video';
    videoFrag.appendChild(a);
    cells.push([videoFrag]);
  }

  const name = centered ? 'hero-banner (centered)' : 'hero-banner';
  const block = WebImporter.Blocks.createBlock(document, { name, cells });
  element.replaceWith(block);
}
